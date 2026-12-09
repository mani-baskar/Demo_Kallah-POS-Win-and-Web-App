import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActorRole, ToastNotice } from '../types/customers';
import {
  BalanceCountSection,
  InventoryCategory,
  InventoryProduct,
  InventorySubModuleId,
  InventoryUnit,
  LedgerReorderSection,
  ProductsCategoriesSection,
  ReservationState,
  StagedAdjustment,
  StockLedgerEntry,
  StockMovementKind,
  StockPolicy,
  StockReservation,
  UnitConversion,
} from '../types/inventory';
import {
  INITIAL_CATEGORIES,
  INITIAL_CONVERSIONS,
  INITIAL_PRODUCTS,
  INITIAL_RESERVATIONS,
  INITIAL_STAGED_ADJUSTMENTS,
  INITIAL_STOCK_LEDGER,
  INITIAL_STOCK_POLICY,
  INITIAL_UNITS,
} from '../data/mockInventory';

const INVENTORY_STORAGE_KEY = 'kallah_pos_inventory_desktop_v1';

export interface PersistedInventoryState {
  categories: InventoryCategory[];
  units: InventoryUnit[];
  conversions: UnitConversion[];
  products: InventoryProduct[];
  reservations: StockReservation[];
  stagedAdjustments: StagedAdjustment[];
  ledger: StockLedgerEntry[];
  policy: StockPolicy;
}

function getInitialInventoryState(): PersistedInventoryState {
  return {
    categories: INITIAL_CATEGORIES,
    units: INITIAL_UNITS,
    conversions: INITIAL_CONVERSIONS,
    products: INITIAL_PRODUCTS,
    reservations: INITIAL_RESERVATIONS,
    stagedAdjustments: INITIAL_STAGED_ADJUSTMENTS,
    ledger: INITIAL_STOCK_LEDGER,
    policy: INITIAL_STOCK_POLICY,
  };
}

function loadInventoryState(): PersistedInventoryState {
  try {
    const raw = localStorage.getItem(INVENTORY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedInventoryState>;
      if (Array.isArray(parsed.products) && parsed.products.length > 0) {
        return {
          ...getInitialInventoryState(),
          ...parsed,
          products: parsed.products,
        };
      }
    }
  } catch {
    // fallback
  }
  return getInitialInventoryState();
}

export function useInventoryModule(
  actorDisplayName: string,
  role: ActorRole,
  pushToast: (msg: string, tone?: ToastNotice['tone']) => void,
) {
  const [state, setState] = useState<PersistedInventoryState>(loadInventoryState);
  const [activeTab, setActiveTab] = useState<InventorySubModuleId>('overview');
  const [productsSection, setProductsSection] =
    useState<ProductsCategoriesSection>('products');
  const [balanceSection, setBalanceSection] =
    useState<BalanceCountSection>('balance');
  const [ledgerSection, setLedgerSection] =
    useState<LedgerReorderSection>('ledger');
  const [selectedProductUid, setSelectedProductUid] = useState<string | null>(
    INITIAL_PRODUCTS[0].uid,
  );
  const [productModal, setProductModal] = useState<{
    open: boolean;
    existing: InventoryProduct | null;
  }>({ open: false, existing: null });

  useEffect(() => {
    try {
      localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  const navigate = useCallback(
    (
      tab: InventorySubModuleId,
      inner?: ProductsCategoriesSection | BalanceCountSection | LedgerReorderSection,
    ) => {
      setActiveTab(tab);
      if (
        tab === 'products_categories' &&
        (inner === 'products' || inner === 'categories_units')
      ) {
        setProductsSection(inner);
      }
      if (tab === 'balance_count' && (inner === 'balance' || inner === 'count_adjust')) {
        setBalanceSection(inner);
      }
      if (tab === 'ledger_reorder' && (inner === 'ledger' || inner === 'reorder')) {
        setLedgerSection(inner);
      }
    },
    [],
  );

  const reservedByProduct = useMemo(() => {
    const map: Record<string, number> = {};
    for (const r of state.reservations) {
      if (r.state === 'ACTIVE') {
        map[r.productUid] = (map[r.productUid] || 0) + r.qty;
      }
    }
    return map;
  }, [state.reservations]);

  const lowStockProducts = useMemo(
    () =>
      state.products.filter(
        (p) => p.isActive && p.onHandQty > 0 && p.onHandQty <= p.reorderThreshold,
      ),
    [state.products],
  );

  const outOfStockProducts = useMemo(
    () => state.products.filter((p) => p.isActive && p.onHandQty <= 0),
    [state.products],
  );

  const negativeProducts = useMemo(
    () => state.products.filter((p) => p.onHandQty < 0),
    [state.products],
  );

  const pendingAdjustmentsCount = useMemo(
    () => state.stagedAdjustments.filter((a) => a.state === 'PENDING').length,
    [state.stagedAdjustments],
  );

  const productName = useCallback(
    (uid: string) => state.products.find((p) => p.uid === uid)?.name || 'Product',
    [state.products],
  );

  // 1. Save Product (create / edit)
  const saveProduct = (data: {
    name: string;
    sku: string;
    barcode: string;
    categoryUid: string;
    unitCode: string;
    sellingPriceRupees: number;
    costPriceRupees: number;
    gstPct: number;
    onHandQty: number;
    reorderThreshold: number;
    reorderTargetQty: number;
    socialCaption: string;
    isActive: boolean;
  }) => {
    const existing = productModal.existing;
    if (existing) {
      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.uid === existing.uid
            ? {
                ...p,
                name: data.name,
                sku: data.sku,
                barcode: data.barcode,
                categoryUid: data.categoryUid,
                unitCode: data.unitCode,
                sellingPricePaise: Math.round(data.sellingPriceRupees * 100),
                costPricePaise: Math.round(data.costPriceRupees * 100),
                gstPct: data.gstPct,
                reorderThreshold: data.reorderThreshold,
                reorderTargetQty: data.reorderTargetQty,
                socialCaption: data.socialCaption,
                isActive: data.isActive,
                updatedAtMs: Date.now(),
              }
            : p,
        ),
      }));
      pushToast(`Product "${data.name}" updated.`);
    } else {
      const uid = `prd-${Date.now().toString(36)}`;
      const created: InventoryProduct = {
        uid,
        name: data.name,
        sku: data.sku,
        barcode: data.barcode,
        categoryUid: data.categoryUid,
        unitCode: data.unitCode,
        sellingPricePaise: Math.round(data.sellingPriceRupees * 100),
        costPricePaise: Math.round(data.costPriceRupees * 100),
        gstPct: data.gstPct,
        onHandQty: data.onHandQty,
        reorderThreshold: data.reorderThreshold,
        reorderTargetQty: data.reorderTargetQty,
        socialCaption: data.socialCaption,
        isActive: data.isActive,
        updatedAtMs: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        products: [created, ...prev.products],
      }));
      setSelectedProductUid(uid);
      pushToast(`Created product "${data.name}" (${data.sku}).`);
    }
    setProductModal({ open: false, existing: null });
  };

  const saveBranchPricing = (
    productUid: string,
    sellingRupees: number,
    costRupees: number,
    gstPct: number,
  ) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.uid === productUid
          ? {
              ...p,
              sellingPricePaise: Math.round(sellingRupees * 100),
              costPricePaise: Math.round(costRupees * 100),
              gstPct,
              updatedAtMs: Date.now(),
            }
          : p,
      ),
    }));
    pushToast(`Branch pricing updated for ${productName(productUid)}.`);
  };

  const saveProductSocialCaption = (productUid: string, caption: string) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.uid === productUid ? { ...p, socialCaption: caption, updatedAtMs: Date.now() } : p,
      ),
    }));
    pushToast('Product social caption saved.');
  };

  const toggleProductLifecycle = (product: InventoryProduct) => {
    const next = !product.isActive;
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.uid === product.uid ? { ...p, isActive: next, updatedAtMs: Date.now() } : p,
      ),
    }));
    pushToast(
      `${product.name} marked ${next ? 'ACTIVE' : 'ARCHIVED'}.`,
      next ? 'success' : 'info',
    );
  };

  const deleteProduct = (productUid: string) => {
    if (role !== 'SUPERVISOR') {
      pushToast('Supervisor role required to delete a product.', 'warning');
      return;
    }
    const name = productName(productUid);
    setState((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p.uid !== productUid),
    }));
    if (selectedProductUid === productUid) {
      setSelectedProductUid(state.products.find((p) => p.uid !== productUid)?.uid || null);
    }
    pushToast(`Deleted product "${name}".`, 'info');
  };

  // 2. Categories, Units & Conversions
  const saveCategory = (name: string, description: string, socialCaption: string) => {
    const code = `CAT-${String(state.categories.length + 1).padStart(2, '0')}`;
    const cat: InventoryCategory = {
      uid: `cat-${Date.now().toString(36)}`,
      code,
      name,
      description,
      socialCaption,
      isActive: true,
    };
    setState((prev) => ({ ...prev, categories: [...prev.categories, cat] }));
    pushToast(`Category "${name}" (${code}) added.`);
  };

  const deleteCategory = (uid: string) => {
    const inUse = state.products.some((p) => p.categoryUid === uid);
    if (inUse) {
      pushToast('Cannot delete a category that still has linked products.', 'warning');
      return;
    }
    setState((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.uid !== uid),
    }));
    pushToast('Category removed.', 'info');
  };

  const saveUnit = (code: string, name: string, allowDecimals: boolean) => {
    const upper = code.trim().toUpperCase();
    if (state.units.some((u) => u.code === upper)) {
      pushToast(`Unit "${upper}" already exists.`, 'warning');
      return;
    }
    setState((prev) => ({
      ...prev,
      units: [
        ...prev.units,
        { uid: `u-${Date.now().toString(36)}`, code: upper, name, allowDecimals },
      ],
    }));
    pushToast(`Unit "${upper}" (${name}) created.`);
  };

  const saveUnitConversion = (
    fromUnitCode: string,
    toUnitCode: string,
    factor: number,
    note: string,
  ) => {
    const rec: UnitConversion = {
      uid: `cnv-${Date.now().toString(36)}`,
      fromUnitCode,
      toUnitCode,
      factor,
      note,
    };
    setState((prev) => ({ ...prev, conversions: [rec, ...prev.conversions] }));
    pushToast(`Saved conversion: 1 ${fromUnitCode} = ${factor} ${toUnitCode}.`);
  };

  // 3. Stock Reservations
  const createReservation = (
    productUid: string,
    qty: number,
    purpose: StockReservation['purpose'],
    note: string,
  ) => {
    const docNo = `RSV-2026-${String(43 + state.reservations.length).padStart(3, '0')}`;
    const rec: StockReservation = {
      uid: `res-${Date.now().toString(36)}`,
      documentNo: docNo,
      productUid,
      qty,
      purpose,
      note,
      state: 'ACTIVE',
      createdAtMs: Date.now(),
      actorName: actorDisplayName,
    };
    setState((prev) => ({ ...prev, reservations: [rec, ...prev.reservations] }));
    pushToast(`Reserved ${qty} units of ${productName(productUid)} (${docNo}).`);
  };

  const updateReservationState = (uid: string, nextState: ReservationState) => {
    setState((prev) => ({
      ...prev,
      reservations: prev.reservations.map((r) =>
        r.uid === uid ? { ...r, state: nextState } : r,
      ),
    }));
    pushToast(`Reservation marked ${nextState}.`, 'info');
  };

  // 4. Idempotent Movement Posting (All 6 canonical kinds + Adjustment)
  const postIdempotentMovement = useCallback(
    (params: {
      kind: StockMovementKind;
      productUid: string;
      qtyDelta: number;
      documentNo: string;
      sourceModule: string;
      note: string;
      idempotencyKey?: string;
    }): boolean => {
      const key =
        params.idempotencyKey ||
        `${params.kind}:${params.documentNo}:${params.productUid}`;
      const duplicate = state.ledger.some((l) => l.idempotencyKey === key);
      if (duplicate) {
        pushToast(
          `Idempotency guard: Movement "${key}" was already posted.`,
          'warning',
        );
        return false;
      }
      const prod = state.products.find((p) => p.uid === params.productUid);
      if (!prod) return false;
      const nextBalance = prod.onHandQty + params.qtyDelta;

      const entry: StockLedgerEntry = {
        uid: `ldg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        idempotencyKey: key,
        documentNo: params.documentNo,
        sourceModule: params.sourceModule,
        kind: params.kind,
        productUid: params.productUid,
        qtyDelta: params.qtyDelta,
        balanceAfter: nextBalance,
        note: params.note,
        actorName: actorDisplayName,
        eventMs: Date.now(),
      };

      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.uid === params.productUid
            ? { ...p, onHandQty: p.onHandQty + params.qtyDelta, updatedAtMs: Date.now() }
            : p,
        ),
        ledger: [entry, ...prev.ledger],
      }));
      return true;
    },
    [state.ledger, state.products, actorDisplayName, pushToast],
  );

  // 5. Count & Adjust (Direct post OR Staged for Supervisor Review)
  const submitCountAdjustment = (
    productUid: string,
    countedQty: number,
    reason: string,
    forceStage: boolean,
  ) => {
    const prod = state.products.find((p) => p.uid === productUid);
    if (!prod) return;
    const delta = countedQty - prod.onHandQty;
    if (delta === 0) {
      pushToast('Counted quantity matches system on-hand quantity (0 variance).', 'info');
      return;
    }

    const docNo = `ADJ-2026-${String(89 + state.stagedAdjustments.length).padStart(3, '0')}`;
    const needsReview =
      forceStage ||
      role !== 'SUPERVISOR' ||
      Math.abs(delta) > state.policy.requireSupervisorAboveVariance;

    if (needsReview) {
      const staged: StagedAdjustment = {
        uid: `adj-rev-${Date.now().toString(36)}`,
        documentNo: docNo,
        productUid,
        systemQty: prod.onHandQty,
        countedQty,
        deltaQty: delta,
        reason,
        submittedBy: actorDisplayName,
        submittedAtMs: Date.now(),
        state: 'PENDING',
      };
      setState((prev) => ({
        ...prev,
        stagedAdjustments: [staged, ...prev.stagedAdjustments],
      }));
      pushToast(
        `Staged ${docNo} (${delta > 0 ? `+${delta}` : delta}) for supervisor review.`,
        'info',
      );
      return;
    }

    const posted = postIdempotentMovement({
      kind: 'ADJUSTMENT',
      productUid,
      qtyDelta: delta,
      documentNo: docNo,
      sourceModule: 'Inventory & Stock',
      note: reason,
    });
    if (posted) {
      pushToast(
        `Posted stock adjustment ${docNo} (${delta > 0 ? `+${delta}` : delta}) for ${prod.name}.`,
      );
    }
  };

  const decideStagedAdjustment = (
    uid: string,
    approve: boolean,
    reviewNote: string,
  ) => {
    if (role !== 'SUPERVISOR') {
      pushToast('Supervisor role required to approve/reject staged adjustments.', 'warning');
      return;
    }
    const item = state.stagedAdjustments.find((a) => a.uid === uid);
    if (!item || item.state !== 'PENDING') return;

    if (approve) {
      postIdempotentMovement({
        kind: 'ADJUSTMENT',
        productUid: item.productUid,
        qtyDelta: item.deltaQty,
        documentNo: item.documentNo,
        sourceModule: 'Inventory & Stock',
        note: `${item.reason} · Supervisor approved: ${reviewNote}`,
      });
    }

    setState((prev) => ({
      ...prev,
      stagedAdjustments: prev.stagedAdjustments.map((a) =>
        a.uid === uid
          ? {
              ...a,
              state: approve ? 'APPROVED' : 'REJECTED',
              reviewedBy: actorDisplayName,
              reviewedAtMs: Date.now(),
              reviewNote,
            }
          : a,
      ),
    }));
    pushToast(
      approve
        ? `Approved & posted adjustment ${item.documentNo}.`
        : `Rejected staged adjustment ${item.documentNo}.`,
      approve ? 'success' : 'info',
    );
  };

  // 6. Reorder Threshold & Stock Policy
  const updateReorderThreshold = (
    productUid: string,
    threshold: number,
    targetQty: number,
  ) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.uid === productUid
          ? {
              ...p,
              reorderThreshold: Math.max(0, threshold),
              reorderTargetQty: Math.max(threshold, targetQty),
              updatedAtMs: Date.now(),
            }
          : p,
      ),
    }));
    pushToast(`Reorder threshold updated for ${productName(productUid)}.`);
  };

  const saveStockPolicy = (
    allowNegativeOnSale: boolean,
    requireSupervisorAboveVariance: number,
    defaultLeadDays: number,
  ) => {
    setState((prev) => ({
      ...prev,
      policy: {
        allowNegativeOnSale,
        requireSupervisorAboveVariance: Math.max(1, requireSupervisorAboveVariance),
        defaultLeadDays: Math.max(1, defaultLeadDays),
        updatedBy: actorDisplayName,
        updatedAtMs: Date.now(),
      },
    }));
    pushToast('Branch stock control policy updated.');
  };

  const resetInventoryDemo = () => {
    try {
      localStorage.removeItem(INVENTORY_STORAGE_KEY);
    } catch {
      // ignore
    }
    setState(getInitialInventoryState());
    setSelectedProductUid(INITIAL_PRODUCTS[0].uid);
  };

  return {
    state,
    activeTab,
    setActiveTab,
    productsSection,
    setProductsSection,
    balanceSection,
    setBalanceSection,
    ledgerSection,
    setLedgerSection,
    selectedProductUid,
    setSelectedProductUid,
    productModal,
    setProductModal,
    navigate,
    reservedByProduct,
    lowStockProducts,
    outOfStockProducts,
    negativeProducts,
    pendingAdjustmentsCount,
    productName,
    resetInventoryDemo,
    handlers: {
      saveProduct,
      saveBranchPricing,
      saveProductSocialCaption,
      toggleProductLifecycle,
      deleteProduct,
      saveCategory,
      deleteCategory,
      saveUnit,
      saveUnitConversion,
      createReservation,
      updateReservationState,
      postIdempotentMovement,
      submitCountAdjustment,
      decideStagedAdjustment,
      updateReorderThreshold,
      saveStockPolicy,
    },
  };
}
