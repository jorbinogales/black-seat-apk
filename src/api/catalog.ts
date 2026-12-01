import { request } from './client';
import type { CatalogCenter, CatalogPackage, CatalogYard, WireUnit } from './types';

export const getPackages = (unit?: WireUnit) => request<CatalogPackage[]>(`/catalog/packages${unit ? `?unit=${unit}` : ''}`);
export const getCenters = (unit?: WireUnit) => request<CatalogCenter[]>(`/catalog/centers${unit ? `?unit=${unit}` : ''}`);
export const getYards = () => request<CatalogYard[]>('/catalog/auction-yards');
