import 'server-only';
import { PUBLIC_INITIAL_PRODUCTS } from '../publicProducts.js';

const privateProductFields = {
  1: { minPrice: 1700, costPrice: 1350, stock: 15, arrivalDate: '26 Oct 2026, 09:00 AM', isLegacyStock: false },
  2: { minPrice: 2450, costPrice: 2150, stock: 8, arrivalDate: 'Existing / Old Stock (Date Unknown)', isLegacyStock: true },
  3: { minPrice: 1400, costPrice: 1180, stock: 12, arrivalDate: 'Existing / Old Stock (Date Unknown)', isLegacyStock: true },
  4: { minPrice: 880, costPrice: 760, stock: 18, arrivalDate: '25 Oct 2026, 11:30 AM', isLegacyStock: false },
  5: { minPrice: 520, costPrice: 410, stock: 22, arrivalDate: '24 Oct 2026, 04:15 PM', isLegacyStock: false },
  6: { minPrice: 260, costPrice: 190, stock: 30, arrivalDate: 'Existing / Old Stock (Date Unknown)', isLegacyStock: true },
  7: { minPrice: 350, costPrice: 260, stock: 25, arrivalDate: 'Existing / Old Stock (Date Unknown)', isLegacyStock: true },
  8: { minPrice: 280, costPrice: 210, stock: 19, arrivalDate: '26 Oct 2026, 10:15 AM', isLegacyStock: false }
};

const initialQrs = [
  { id: 1, name: 'Mujahid Electronic Goods (Saqib Main)', upiId: '9625035483@ybl', customQrImage: '' },
  { id: 2, name: 'Mujahid Counter (+91 8802572514)', upiId: '8802572514@paytm', customQrImage: '' },
  { id: 3, name: 'Mujahid Alt (+91 8595431454)', upiId: '8595431454@okaxis', customQrImage: '' }
];

const initialRawMaterials = [
  { id: 1, name: 'Dawat Printed Black Leather Bag', stock: 25, unitCost: 320, qtyPerKit: 1 },
  { id: 2, name: 'Rechargeable Amplifier Speaker Unit', stock: 20, unitCost: 650, qtyPerKit: 1 },
  { id: 3, name: 'Collar / Headband Condenser Mic Capsule', stock: 30, unitCost: 180, qtyPerKit: 1 },
  { id: 4, name: 'Heavy-Duty Charger & Backup Lead', stock: 28, unitCost: 200, qtyPerKit: 1 }
];

export function getAdminBootstrapData() {
  return {
    products: PUBLIC_INITIAL_PRODUCTS.map(({ available: _available, ...product }) => ({
      ...product,
      ...privateProductFields[product.id],
      itemType: 'FINISHED_GOOD',
      syncStatus: 'PENDING_SYNC'
    })),
    qrs: initialQrs,
    rawMaterials: initialRawMaterials
  };
}
