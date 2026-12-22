import 'server-only';
import { PUBLIC_INITIAL_PRODUCTS } from '../publicProducts.js';

const privateProductFields = {
  1: { minPrice: 1700, costPrice: 1350, stock: 15, arrivalDate: 'Existing Stock', isLegacyStock: true },
  2: { minPrice: 2500, costPrice: 2500, stock: 10, arrivalDate: 'Existing Stock', isLegacyStock: false },
  3: { minPrice: 1400, costPrice: 1180, stock: 12, arrivalDate: 'Existing Stock', isLegacyStock: true },
  4: { minPrice: 920, costPrice: 820, stock: 9, arrivalDate: 'Existing Stock', isLegacyStock: false },
  5: { minPrice: 520, costPrice: 410, stock: 22, arrivalDate: 'Existing Stock', isLegacyStock: false },
  6: { minPrice: 600, costPrice: 480, stock: 16, arrivalDate: 'Existing Stock', isLegacyStock: false },
  7: { minPrice: 1000, costPrice: 850, stock: 14, arrivalDate: 'Existing Stock', isLegacyStock: false },
  8: { minPrice: 430, costPrice: 350, stock: 14, arrivalDate: 'Existing Stock', isLegacyStock: false }
};

const initialQrs = [
  { id: 1, name: 'Mujahid Electronic Goods (Main)', upiId: '8802572514@paytm', customQrImage: '' },
  { id: 2, name: 'Mujahid Electronic Goods (Alt)', upiId: '8595431454@okaxis', customQrImage: '' }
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
    rawMaterials: []
  };
}
