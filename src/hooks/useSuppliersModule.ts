import { useCallback, useEffect, useMemo, useState } from 'react';
import { ToastNotice } from '../types/customers';
import {
  DirectoryCatalogSection,
  InboundCatalogProposal,
  PayablesPerformanceSection,
  PurchaseCoordination,
  RawMaterialProduct,
  RfqRecord,
  SelectedOfferRecord,
  ShipmentProposal,
  SourcingOrdersSection,
  SupplierCatalogOffer,
  SupplierConnection,
  SupplierPayable,
  SupplierProfile,
  SupplierQualityScore,
  SupplierSubModuleId,
  SupplierTerms,
} from '../types/suppliers';
import {
  INITIAL_CATALOG_OFFERS,
  INITIAL_CONNECTIONS,
  INITIAL_COORDINATIONS,
  INITIAL_INBOUND_PROPOSALS,
  INITIAL_PAYABLES,
  INITIAL_QUALITY_SCORES,
  INITIAL_RAW_PRODUCTS,
  INITIAL_RFQS,
  INITIAL_SELECTED_OFFERS,
  INITIAL_SHIPMENT_PROPOSALS,
  INITIAL_SUPPLIERS,
  INITIAL_SUPPLIER_TERMS,
} from '../data/mockSuppliers';
import { formatRupeesFromPaise as formatRupees } from '../utils/formatters';

const SUPPLIERS_STORAGE_KEY = 'kallah_pos_suppliers_desktop_v1';

export interface PersistedSuppliersState {
  suppliers: SupplierProfile[];
  termsByParty: Record<string, SupplierTerms>;
  products: RawMaterialProduct[];
  offers: SupplierCatalogOffer[];
  inboundProposals: InboundCatalogProposal[];
  rfqs: RfqRecord[];
  selectedOffers: SelectedOfferRecord[];
  coordinations: PurchaseCoordination[];
  payables: SupplierPayable[];
  qualityScores: SupplierQualityScore[];
  connections: SupplierConnection[];
  shipmentProposals: ShipmentProposal[];
}

function getInitialSuppliersState(): PersistedSuppliersState {
  return {
    suppliers: INITIAL_SUPPLIERS,
    termsByParty: INITIAL_SUPPLIER_TERMS,
    products: INITIAL_RAW_PRODUCTS,
    offers: INITIAL_CATALOG_OFFERS,
    inboundProposals: INITIAL_INBOUND_PROPOSALS,
    rfqs: INITIAL_RFQS,
    selectedOffers: INITIAL_SELECTED_OFFERS,
    coordinations: INITIAL_COORDINATIONS,
    payables: INITIAL_PAYABLES,
    qualityScores: INITIAL_QUALITY_SCORES,
    connections: INITIAL_CONNECTIONS,
    shipmentProposals: INITIAL_SHIPMENT_PROPOSALS,
  };
}

function loadSuppliersState(): PersistedSuppliersState {
  try {
    const raw = localStorage.getItem(SUPPLIERS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedSuppliersState>;
      if (Array.isArray(parsed.suppliers) && parsed.suppliers.length > 0) {
        return {
          ...getInitialSuppliersState(),
          ...parsed,
          suppliers: parsed.suppliers,
        };
      }
    }
  } catch {
    // fallback to default bakery supplier dataset
  }
  return getInitialSuppliersState();
}

export function useSuppliersModule(
  actorDisplayName: string,
  pushToast: (msg: string, tone?: ToastNotice['tone']) => void,
) {
  const [state, setState] = useState<PersistedSuppliersState>(loadSuppliersState);
  const [activeTab, setActiveTab] = useState<SupplierSubModuleId>('overview');
  const [directorySection, setDirectorySection] =
    useState<DirectoryCatalogSection>('directory');
  const [sourcingSection, setSourcingSection] = useState<SourcingOrdersSection>('quotes');
  const [payablesSection, setPayablesSection] =
    useState<PayablesPerformanceSection>('payables');
  const [selectedSupplierUid, setSelectedSupplierUid] = useState<string | null>(
    INITIAL_SUPPLIERS[0].partyUid,
  );

  // Modal states
  const [supplierFormModal, setSupplierFormModal] = useState<{
    open: boolean;
    existing: SupplierProfile | null;
  }>({ open: false, existing: null });
  const [termsSupplier, setTermsSupplier] = useState<SupplierProfile | null>(null);
  const [offerModal, setOfferModal] = useState<{ open: boolean; supplierUid?: string }>({
    open: false,
  });
  const [inboundModal, setInboundModal] = useState<{ open: boolean; supplierUid?: string }>({
    open: false,
  });
  const [reviewInboundModal, setReviewInboundModal] = useState<{
    proposal: InboundCatalogProposal | null;
    approve: boolean;
  }>({ proposal: null, approve: true });
  const [rfqOpen, setRfqOpen] = useState(false);
  const [selectingOffer, setSelectingOffer] = useState<SupplierCatalogOffer | null>(null);
  const [requestPoModal, setRequestPoModal] = useState<{ open: boolean; supplierUid?: string }>({
    open: false,
  });
  const [ackCoord, setAckCoord] = useState<PurchaseCoordination | null>(null);
  const [commitCoord, setCommitCoord] = useState<PurchaseCoordination | null>(null);
  const [dispatchCoord, setDispatchCoord] = useState<PurchaseCoordination | null>(null);
  const [qualityModal, setQualityModal] = useState<{ open: boolean; supplierUid?: string }>({
    open: false,
  });
  const [connectModal, setConnectModal] = useState<{ open: boolean; supplierUid?: string }>({
    open: false,
  });
  const [shipmentModal, setShipmentModal] = useState<{ open: boolean; supplierUid?: string }>({
    open: false,
  });
  const [decideShipmentModal, setDecideShipmentModal] = useState<{
    proposal: ShipmentProposal | null;
    accept: boolean;
  }>({ proposal: null, accept: true });

  useEffect(() => {
    try {
      localStorage.setItem(SUPPLIERS_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  const supplierName = useCallback(
    (uid: string) => state.suppliers.find((s) => s.partyUid === uid)?.name || 'Supplier',
    [state.suppliers],
  );
  const productName = useCallback(
    (uid: string) => state.products.find((p) => p.productUid === uid)?.name || 'Product',
    [state.products],
  );

  const navigate = useCallback(
    (
      tab: SupplierSubModuleId,
      inner?: DirectoryCatalogSection | SourcingOrdersSection | PayablesPerformanceSection,
    ) => {
      setActiveTab(tab);
      if (tab === 'directory_catalog' && (inner === 'directory' || inner === 'catalog')) {
        setDirectorySection(inner);
      }
      if (tab === 'sourcing_orders' && (inner === 'quotes' || inner === 'coordination')) {
        setSourcingSection(inner);
      }
      if (tab === 'payables_performance' && (inner === 'payables' || inner === 'performance')) {
        setPayablesSection(inner);
      }
    },
    [],
  );

  const inspectSupplier = useCallback((uid: string) => {
    setSelectedSupplierUid(uid);
    setActiveTab('directory_catalog');
    setDirectorySection('directory');
  }, []);

  // Derived counters for sidebar badges
  const pendingInboundCount = useMemo(
    () => state.inboundProposals.filter((p) => p.state === 'PENDING').length,
    [state.inboundProposals],
  );
  const openPosCount = useMemo(
    () => state.coordinations.filter((c) => c.state !== 'DISPATCHED').length,
    [state.coordinations],
  );
  const overduePayablesCount = useMemo(
    () => state.payables.filter((p) => p.state === 'OVERDUE').length,
    [state.payables],
  );
  const pendingShipmentsCount = useMemo(
    () => state.shipmentProposals.filter((s) => s.state === 'PROPOSED').length,
    [state.shipmentProposals],
  );

  // ── Mutation Handlers (All 25 Canonical Supplier Functions) ──

  const handleSaveSupplier = (data: {
    name: string;
    phone: string;
    taxNumber: string;
    address: string;
    category: string;
    isActive: boolean;
  }) => {
    const existing = supplierFormModal.existing;
    if (existing) {
      setState((prev) => ({
        ...prev,
        suppliers: prev.suppliers.map((s) =>
          s.partyUid === existing.partyUid ? { ...s, ...data } : s,
        ),
      }));
      pushToast(`Supplier "${data.name}" updated.`);
    } else {
      const nextId = Math.max(2000, ...state.suppliers.map((s) => s.partyId)) + 1;
      const uid = `sup-${String(nextId - 2000).padStart(3, '0')}-${Date.now().toString(36).slice(-3)}`;
      const created: SupplierProfile = {
        partyUid: uid,
        partyId: nextId,
        ...data,
        joinedAtMs: Date.now(),
        lastOrderMs: Date.now(),
        totalOrdersCount: 0,
        ytdPurchasePaise: 0,
      };
      setState((prev) => ({ ...prev, suppliers: [created, ...prev.suppliers] }));
      setSelectedSupplierUid(uid);
      pushToast(`Supplier "${data.name}" added to branch directory.`);
    }
    setSupplierFormModal({ open: false, existing: null });
  };

  const handleToggleBranchEligibility = (supplier: SupplierProfile) => {
    const next = !supplier.isActive;
    setState((prev) => ({
      ...prev,
      suppliers: prev.suppliers.map((s) =>
        s.partyUid === supplier.partyUid ? { ...s, isActive: next } : s,
      ),
    }));
    pushToast(
      `${supplier.name} marked ${next ? 'ELIGIBLE for branch sourcing' : 'PAUSED'}.`,
      next ? 'success' : 'info',
    );
  };

  const handleSaveTerms = (
    partyUid: string,
    paymentTerms: string,
    creditLimitRupees: number,
    returnPolicy: string,
  ) => {
    setState((prev) => ({
      ...prev,
      termsByParty: {
        ...prev.termsByParty,
        [partyUid]: {
          partyUid,
          paymentTerms,
          creditLimitPaise: Math.round(creditLimitRupees * 100),
          returnPolicy,
          updatedAtMs: Date.now(),
          updatedBy: actorDisplayName,
        },
      },
    }));
    setTermsSupplier(null);
    pushToast(`Relationship terms updated for ${supplierName(partyUid)}.`);
  };

  const handleSaveCatalogOffer = (data: {
    supplierUid: string;
    productUid: string;
    unitPriceRupees: number;
    estFreightRupees: number;
    estTaxRupees: number;
    moq: number;
    leadDays: number;
  }) => {
    const offer: SupplierCatalogOffer = {
      recordUid: `off-${Date.now()}`,
      supplierUid: data.supplierUid,
      productUid: data.productUid,
      unitPricePaise: Math.round(data.unitPriceRupees * 100),
      estFreightPaise: Math.round(data.estFreightRupees * 100),
      estTaxPaise: Math.round(data.estTaxRupees * 100),
      moq: data.moq,
      leadDays: data.leadDays,
      state: 'ACTIVE',
      validFromMs: Date.now(),
      updatedBy: actorDisplayName,
    };
    setState((prev) => ({ ...prev, offers: [offer, ...prev.offers] }));
    setOfferModal({ open: false });
    pushToast(`Catalog offer saved for ${productName(data.productUid)}.`);
  };

  const handleSubmitInboundProposal = (data: {
    supplierUid: string;
    productUid: string;
    proposedRateRupees: number;
    estFreightRupees: number;
    estTaxRupees: number;
    moq: number;
    leadDays: number;
    note: string;
  }) => {
    const docNo = `INB-2026-${String(state.inboundProposals.length + 31).padStart(3, '0')}`;
    const prop: InboundCatalogProposal = {
      recordUid: `inb-${Date.now()}`,
      documentNo: docNo,
      supplierUid: data.supplierUid,
      productUid: data.productUid,
      proposedRatePaise: Math.round(data.proposedRateRupees * 100),
      estFreightPaise: Math.round(data.estFreightRupees * 100),
      estTaxPaise: Math.round(data.estTaxRupees * 100),
      moq: data.moq,
      leadDays: data.leadDays,
      proposalNote: data.note,
      state: 'PENDING',
      createdAtMs: Date.now(),
    };
    setState((prev) => ({
      ...prev,
      inboundProposals: [prop, ...prev.inboundProposals],
    }));
    setInboundModal({ open: false });
    pushToast(`Inbound catalog proposal ${docNo} queued for supervisor review.`);
  };

  const handleConfirmReviewInbound = (
    proposalUid: string,
    approve: boolean,
    reviewNote: string,
  ) => {
    const prop = state.inboundProposals.find((p) => p.recordUid === proposalUid);
    if (!prop) return;

    setState((prev) => {
      const updatedProposals = prev.inboundProposals.map((p) =>
        p.recordUid === proposalUid
          ? {
              ...p,
              state: approve ? ('APPROVED' as const) : ('REJECTED' as const),
              reviewedAtMs: Date.now(),
              reviewedBy: actorDisplayName,
              reviewNote,
            }
          : p,
      );

      if (!approve) {
        return { ...prev, inboundProposals: updatedProposals };
      }

      const promotedOffer: SupplierCatalogOffer = {
        recordUid: `off-${Date.now()}`,
        supplierUid: prop.supplierUid,
        productUid: prop.productUid,
        unitPricePaise: prop.proposedRatePaise,
        estFreightPaise: prop.estFreightPaise,
        estTaxPaise: prop.estTaxPaise,
        moq: prop.moq,
        leadDays: prop.leadDays,
        state: 'ACTIVE',
        validFromMs: Date.now(),
        updatedBy: actorDisplayName,
      };
      return {
        ...prev,
        inboundProposals: updatedProposals,
        offers: [promotedOffer, ...prev.offers],
      };
    });

    setReviewInboundModal({ proposal: null, approve: true });
    pushToast(
      approve
        ? `Approved ${prop.documentNo} & activated catalog offer.`
        : `Rejected inbound proposal ${prop.documentNo}.`,
      approve ? 'success' : 'info',
    );
  };

  const handlePrepareRfq = (productUid: string, requiredQty: number, notes: string) => {
    const docNo = `RFQ-2026-${111 + state.rfqs.length}`;
    const rfq: RfqRecord = {
      recordUid: `rfq-${Date.now()}`,
      documentNo: docNo,
      productUid,
      requiredQty,
      notes,
      state: 'OPEN',
      createdAtMs: Date.now(),
      createdBy: actorDisplayName,
    };
    setState((prev) => ({ ...prev, rfqs: [rfq, ...prev.rfqs] }));
    setRfqOpen(false);
    pushToast(`Prepared ${docNo} for ${productName(productUid)}.`);
  };

  const handleConfirmSelectOffer = (
    offer: SupplierCatalogOffer,
    decisionNote: string,
  ) => {
    const docNo = `SEL-2026-${String(54 + state.selectedOffers.length).padStart(3, '0')}`;
    const rec: SelectedOfferRecord = {
      recordUid: `sel-${Date.now()}`,
      documentNo: docNo,
      offerUid: offer.recordUid,
      supplierUid: offer.supplierUid,
      productUid: offer.productUid,
      landedCostPaise: offer.unitPricePaise + offer.estFreightPaise + offer.estTaxPaise,
      moq: offer.moq,
      leadDays: offer.leadDays,
      decisionNote,
      selectedAtMs: Date.now(),
      selectedBy: actorDisplayName,
    };
    setState((prev) => ({ ...prev, selectedOffers: [rec, ...prev.selectedOffers] }));
    setSelectingOffer(null);
    pushToast(
      `Selected ${supplierName(offer.supplierUid)} (${docNo}) for ${productName(offer.productUid)}.`,
    );
  };

  const handleRequestPoConfirm = (
    supplierUid: string,
    poRef: string,
    requestNote: string,
  ) => {
    const rec: PurchaseCoordination = {
      recordUid: `crd-${Date.now()}`,
      documentNo: poRef,
      supplierUid,
      requestNote,
      state: 'REQUESTED',
      requestedAtMs: Date.now(),
      actorName: actorDisplayName,
    };
    setState((prev) => ({ ...prev, coordinations: [rec, ...prev.coordinations] }));
    setRequestPoModal({ open: false });
    pushToast(`PO confirmation requested for ${poRef}.`);
  };

  const handleRecordAck = (coordUid: string, ackRef: string) => {
    setState((prev) => ({
      ...prev,
      coordinations: prev.coordinations.map((c) =>
        c.recordUid === coordUid
          ? {
              ...c,
              state: 'ACKNOWLEDGED',
              ackRef,
              acknowledgedAtMs: Date.now(),
            }
          : c,
      ),
    }));
    setAckCoord(null);
    pushToast(`Supplier acknowledgement (${ackRef}) recorded.`);
  };

  const handleRecordDeliveryCommit = (
    coordUid: string,
    promisedMs: number,
    note: string,
  ) => {
    setState((prev) => ({
      ...prev,
      coordinations: prev.coordinations.map((c) =>
        c.recordUid === coordUid
          ? {
              ...c,
              state: 'COMMITTED',
              promisedDeliveryMs: promisedMs,
              commitmentNote: note,
              committedAtMs: Date.now(),
            }
          : c,
      ),
    }));
    setCommitCoord(null);
    pushToast('Delivery commitment date recorded.');
  };

  const handleRecordDispatch = (
    coordUid: string,
    dispatchRef: string,
    carrier: string,
  ) => {
    setState((prev) => ({
      ...prev,
      coordinations: prev.coordinations.map((c) =>
        c.recordUid === coordUid
          ? {
              ...c,
              state: 'DISPATCHED',
              dispatchRef,
              carrier,
              dispatchedAtMs: Date.now(),
            }
          : c,
      ),
    }));
    setDispatchCoord(null);
    pushToast(`Dispatch reference (${dispatchRef}) recorded.`);
  };

  const handleRecordQuality = (
    supplierUid: string,
    rating: 1 | 2 | 3 | 4 | 5,
    onTimeDelivery: boolean,
    remarks: string,
  ) => {
    const rec: SupplierQualityScore = {
      recordUid: `qsc-${Date.now()}`,
      supplierUid,
      rating,
      onTimeDelivery,
      remarks,
      eventMs: Date.now(),
      actorName: actorDisplayName,
    };
    setState((prev) => ({ ...prev, qualityScores: [rec, ...prev.qualityScores] }));
    setQualityModal({ open: false });
    pushToast(`Quality score (${rating} ★) logged for ${supplierName(supplierUid)}.`);
  };

  const handleSendConnection = (
    supplierUid: string,
    connectHandle: string,
    note: string,
  ) => {
    const docNo = `B2B-2026-${String(26 + state.connections.length).padStart(3, '0')}`;
    const rec: SupplierConnection = {
      recordUid: `con-${Date.now()}`,
      documentNo: docNo,
      supplierUid,
      connectHandle,
      note,
      state: 'CONNECTED',
      connectedAtMs: Date.now(),
      actorName: actorDisplayName,
    };
    setState((prev) => ({
      ...prev,
      connections: [
        rec,
        ...prev.connections.filter((c) => c.supplierUid !== supplierUid),
      ],
    }));
    setConnectModal({ open: false });
    pushToast(`B2B connection established with ${supplierName(supplierUid)}.`);
  };

  const handleCreateShipmentProposal = (supplierUid: string, details: string) => {
    const docNo = `SHP-2026-${String(86 + state.shipmentProposals.length).padStart(3, '0')}`;
    const rec: ShipmentProposal = {
      recordUid: `shp-${Date.now()}`,
      documentNo: docNo,
      supplierUid,
      details,
      state: 'PROPOSED',
      proposedAtMs: Date.now(),
    };
    setState((prev) => ({
      ...prev,
      shipmentProposals: [rec, ...prev.shipmentProposals],
    }));
    setShipmentModal({ open: false });
    pushToast(`Shipment proposal ${docNo} logged.`);
  };

  const handleDecideShipment = (
    proposalUid: string,
    accept: boolean,
    decisionNote: string,
  ) => {
    setState((prev) => ({
      ...prev,
      shipmentProposals: prev.shipmentProposals.map((s) =>
        s.recordUid === proposalUid
          ? {
              ...s,
              state: accept ? 'ACCEPTED' : 'REJECTED',
              decisionNote,
              decidedAtMs: Date.now(),
              decidedBy: actorDisplayName,
            }
          : s,
      ),
    }));
    setDecideShipmentModal({ proposal: null, accept: true });
    pushToast(
      accept ? 'Shipment proposal accepted for dock receiving.' : 'Shipment proposal declined.',
      accept ? 'success' : 'info',
    );
  };

  const handleCopyPaymentAdvice = (payable: SupplierPayable) => {
    const msg = `Ponmalar Bakery & Foods (Anna Nagar East) — Payment status inquiry/advice for Bill ${payable.documentNo} (PO ${payable.poRef || '-'}), Balance ${formatRupees(payable.outstandingPaise)}.`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(msg).catch(() => {});
    }
    pushToast(`Payment advice copied for ${supplierName(payable.supplierUid)}.`, 'info');
  };

  const resetSuppliersDemo = () => {
    try {
      localStorage.removeItem(SUPPLIERS_STORAGE_KEY);
    } catch {
      // ignore
    }
    setState(getInitialSuppliersState());
    setSelectedSupplierUid(INITIAL_SUPPLIERS[0].partyUid);
  };

  return {
    state,
    activeTab,
    setActiveTab,
    directorySection,
    setDirectorySection,
    sourcingSection,
    setSourcingSection,
    payablesSection,
    setPayablesSection,
    selectedSupplierUid,
    setSelectedSupplierUid,
    navigate,
    inspectSupplier,
    supplierName,
    productName,
    pendingInboundCount,
    openPosCount,
    overduePayablesCount,
    pendingShipmentsCount,
    resetSuppliersDemo,
    modals: {
      supplierFormModal,
      setSupplierFormModal,
      termsSupplier,
      setTermsSupplier,
      offerModal,
      setOfferModal,
      inboundModal,
      setInboundModal,
      reviewInboundModal,
      setReviewInboundModal,
      rfqOpen,
      setRfqOpen,
      selectingOffer,
      setSelectingOffer,
      requestPoModal,
      setRequestPoModal,
      ackCoord,
      setAckCoord,
      commitCoord,
      setCommitCoord,
      dispatchCoord,
      setDispatchCoord,
      qualityModal,
      setQualityModal,
      connectModal,
      setConnectModal,
      shipmentModal,
      setShipmentModal,
      decideShipmentModal,
      setDecideShipmentModal,
    },
    handlers: {
      handleSaveSupplier,
      handleToggleBranchEligibility,
      handleSaveTerms,
      handleSaveCatalogOffer,
      handleSubmitInboundProposal,
      handleConfirmReviewInbound,
      handlePrepareRfq,
      handleConfirmSelectOffer,
      handleRequestPoConfirm,
      handleRecordAck,
      handleRecordDeliveryCommit,
      handleRecordDispatch,
      handleRecordQuality,
      handleSendConnection,
      handleCreateShipmentProposal,
      handleDecideShipment,
      handleCopyPaymentAdvice,
    },
  };
}
