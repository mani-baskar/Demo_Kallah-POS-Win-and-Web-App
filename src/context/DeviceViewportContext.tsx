import { createContext, useContext } from 'react';
import type { EffectiveDeviceClass } from '../types/rbac';

export const DeviceViewportContext = createContext<EffectiveDeviceClass>('desktop');

export function useDeviceClass(): EffectiveDeviceClass {
  return useContext(DeviceViewportContext);
}
