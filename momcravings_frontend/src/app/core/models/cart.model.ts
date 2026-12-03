export interface CartItem {
  foodId: string;
  name: string;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
}

export interface CartTotals {
  itemCount: number;
  subtotal: number;
  discount: number;
  deliveryCharge: number;
  total: number;
}
