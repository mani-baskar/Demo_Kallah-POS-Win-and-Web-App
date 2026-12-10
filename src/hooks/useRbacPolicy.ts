import { useCallback, useEffect, useMemo, useState } from 'react';
import { PosModuleId } from '../data/moduleRegistry';
import { ToastNotice } from '../types/customers';
import {
  DEFAULT_RBAC_POLICY,
  FeaturePermissionId,
  RbacPolicyMatrix,
  RoleAccessPolicy,
  UserRoleId,
  canAccessSubModule,
  getRoleProfile,
} from '../types/rbac';

const RBAC_STORAGE_KEY = 'kallah_pos_rbac_policy_v1';
const ACTIVE_ROLE_STORAGE_KEY = 'kallah_pos_active_user_role_v1';

function loadPolicyMatrix(): RbacPolicyMatrix {
  try {
    const raw = localStorage.getItem(RBAC_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<RbacPolicyMatrix>;
      const merged: RbacPolicyMatrix = {
        OWNER: {
          modules: { ...DEFAULT_RBAC_POLICY.OWNER.modules, ...parsed.OWNER?.modules, administration: true },
          features: { ...DEFAULT_RBAC_POLICY.OWNER.features, ...parsed.OWNER?.features, manageRbacPolicy: true },
        },
        SUPERVISOR: {
          modules: { ...DEFAULT_RBAC_POLICY.SUPERVISOR.modules, ...parsed.SUPERVISOR?.modules },
          features: { ...DEFAULT_RBAC_POLICY.SUPERVISOR.features, ...parsed.SUPERVISOR?.features },
        },
        CASHIER: {
          modules: { ...DEFAULT_RBAC_POLICY.CASHIER.modules, ...parsed.CASHIER?.modules },
          features: { ...DEFAULT_RBAC_POLICY.CASHIER.features, ...parsed.CASHIER?.features },
        },
        KITCHEN: {
          modules: { ...DEFAULT_RBAC_POLICY.KITCHEN.modules, ...parsed.KITCHEN?.modules },
          features: { ...DEFAULT_RBAC_POLICY.KITCHEN.features, ...parsed.KITCHEN?.features },
        },
      };
      return merged;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_RBAC_POLICY;
}

function loadActiveRole(): UserRoleId {
  try {
    const raw = localStorage.getItem(ACTIVE_ROLE_STORAGE_KEY);
    if (raw === 'OWNER' || raw === 'SUPERVISOR' || raw === 'CASHIER' || raw === 'KITCHEN') {
      return raw;
    }
  } catch {
    // ignore
  }
  return 'OWNER';
}

export function useRbacPolicy(pushToast: (msg: string, tone?: ToastNotice['tone']) => void) {
  const [userRole, setUserRole] = useState<UserRoleId>(loadActiveRole);
  const [policyMatrix, setPolicyMatrix] = useState<RbacPolicyMatrix>(loadPolicyMatrix);

  useEffect(() => {
    try {
      localStorage.setItem(RBAC_STORAGE_KEY, JSON.stringify(policyMatrix));
    } catch {
      // ignore
    }
  }, [policyMatrix]);

  useEffect(() => {
    try {
      localStorage.setItem(ACTIVE_ROLE_STORAGE_KEY, userRole);
    } catch {
      // ignore
    }
  }, [userRole]);

  const activePolicy: RoleAccessPolicy = policyMatrix[userRole];
  const activeProfile = useMemo(() => getRoleProfile(userRole), [userRole]);

  const allowedModuleIds = useMemo(
    () =>
      (Object.keys(activePolicy.modules) as PosModuleId[]).filter(
        (id) => activePolicy.modules[id],
      ),
    [activePolicy.modules],
  );

  const canViewModule = useCallback(
    (moduleId: PosModuleId) => Boolean(activePolicy.modules[moduleId]),
    [activePolicy.modules],
  );

  const canUseFeature = useCallback(
    (featureId: FeaturePermissionId) => Boolean(activePolicy.features[featureId]),
    [activePolicy.features],
  );

  const canViewSubModule = useCallback(
    (moduleId: PosModuleId, subModuleId: string) =>
      canAccessSubModule(activePolicy, moduleId, subModuleId),
    [activePolicy],
  );

  const toggleModulePermission = useCallback(
    (targetRole: UserRoleId, moduleId: PosModuleId) => {
      if (!activePolicy.features.manageRbacPolicy) {
        pushToast('Only roles with RBAC Policy permission can modify user access.', 'warning');
        return;
      }
      if (targetRole === 'OWNER' && moduleId === 'administration') {
        pushToast('Owner must retain Administration access to prevent policy lockout.', 'warning');
        return;
      }
      setPolicyMatrix((prev) => {
        const current = prev[targetRole].modules[moduleId];
        const enabledCount = Object.values(prev[targetRole].modules).filter(Boolean).length;
        if (current && enabledCount <= 1) {
          pushToast(`${getRoleProfile(targetRole).label} must keep at least 1 visible module.`, 'warning');
          return prev;
        }
        return {
          ...prev,
          [targetRole]: {
            ...prev[targetRole],
            modules: {
              ...prev[targetRole].modules,
              [moduleId]: !current,
            },
          },
        };
      });
    },
    [activePolicy.features.manageRbacPolicy, pushToast],
  );

  const toggleFeaturePermission = useCallback(
    (targetRole: UserRoleId, featureId: FeaturePermissionId) => {
      if (!activePolicy.features.manageRbacPolicy) {
        pushToast('Only roles with RBAC Policy permission can modify function permissions.', 'warning');
        return;
      }
      if (targetRole === 'OWNER' && featureId === 'manageRbacPolicy') {
        pushToast('Owner must keep RBAC management enabled.', 'warning');
        return;
      }
      setPolicyMatrix((prev) => ({
        ...prev,
        [targetRole]: {
          ...prev[targetRole],
          features: {
            ...prev[targetRole].features,
            [featureId]: !prev[targetRole].features[featureId],
          },
        },
      }));
    },
    [activePolicy.features.manageRbacPolicy, pushToast],
  );

  const resetRbacPolicy = useCallback(() => {
    setPolicyMatrix(DEFAULT_RBAC_POLICY);
    try {
      localStorage.removeItem(RBAC_STORAGE_KEY);
    } catch {
      // ignore
    }
    pushToast('4-Role RBAC access policy restored to branch defaults.', 'info');
  }, [pushToast]);

  const switchUserRole = useCallback(
    (nextRole: UserRoleId) => {
      setUserRole(nextRole);
      const profile = getRoleProfile(nextRole);
      const visibleCount = Object.values(policyMatrix[nextRole].modules).filter(Boolean).length;
      pushToast(
        `Switched to ${profile.label} (${profile.userName}) · ${visibleCount} modules visible.`,
        'info',
      );
    },
    [policyMatrix, pushToast],
  );

  return {
    userRole,
    activeProfile,
    activePolicy,
    policyMatrix,
    allowedModuleIds,
    canViewModule,
    canUseFeature,
    canViewSubModule,
    switchUserRole,
    toggleModulePermission,
    toggleFeaturePermission,
    resetRbacPolicy,
  };
}
