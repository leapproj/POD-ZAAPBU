import { MenuItem, CartItem, TransactionSummary } from '../types';

export const MENU_ITEMS: MenuItem[] = [
  // --- RICE CUP (10% OFF) ---
  { 
    id: 'rc_1', 
    name: 'Pad Krapao Gai (Basil Chicken)', 
    description: 'Minced chicken stir-fried with holy basil, chili, and served over steamed rice. (No Pork)', 
    price: 50.00, 
    category: 'Rice Cup',
    discountPercentage: 10,
    isAvailable: true
  },
  { 
    id: 'rc_2', 
    name: 'Pad Krapao Nua (Basil Beef)', 
    description: 'Ground beef stir-fried with holy basil, chili, and served over steamed rice.', 
    price: 50.00, 
    category: 'Rice Cup',
    discountPercentage: 10,
    isAvailable: true
  },
  { 
    id: 'rc_3', 
    name: 'Pad Kratiyam Gai (Garlic Chicken)', 
    description: 'Sliced chicken thigh or breast fillet stir-fried in a rich garlic-pepper sauce, served over rice.', 
    price: 50.00, 
    category: 'Rice Cup',
    discountPercentage: 10,
    isAvailable: true
  },
  { 
    id: 'rc_4', 
    name: 'Pad Thai Wonsin (Glass Noodle)', 
    description: 'Stir-fried glass noodles with dried small shrimp, tofu, egg, and vegetables.', 
    price: 50.00, 
    category: 'Rice Cup',
    discountPercentage: 10,
    isAvailable: true
  },

  // --- RICE BOWL (20% OFF) ---
  { 
    id: 'rb_1', 
    name: 'Pad Krapao Gai (Chicken Bowl)', 
    description: 'Large serving of Basil Chicken served over rice.', 
    price: 145.00, 
    category: 'Rice Bowl',
    discountPercentage: 20,
    isAvailable: true
  },
  { 
    id: 'rb_2', 
    name: 'Pad Krapao Nua (Beef Bowl)', 
    description: 'Large serving of Basil Beef served over rice.', 
    price: 145.00, 
    category: 'Rice Bowl',
    discountPercentage: 20,
    isAvailable: true
  },
  { 
    id: 'rb_3', 
    name: 'Pad Kratiyam Gai (Garlic Chicken Bowl)', 
    description: 'Large serving of chicken stir-fried in rich garlic-pepper sauce, served over rice.', 
    price: 145.00, 
    category: 'Rice Bowl',
    discountPercentage: 20,
    isAvailable: true
  },
  { 
    id: 'rb_4', 
    name: 'Khao Mun Gai (Steamed Chicken)', 
    description: 'Steamed chicken served over fragrant rice with a dipping sauce.', 
    price: 145.00, 
    category: 'Rice Bowl',
    discountPercentage: 20,
    isAvailable: true
  },
  { 
    id: 'rb_5', 
    name: 'Khao Mun Tod (Fried Chicken)', 
    description: 'Crispy fried chicken served over fragrant rice with a dipping sauce.', 
    price: 145.00, 
    category: 'Rice Bowl',
    discountPercentage: 20,
    isAvailable: true
  },
  { 
    id: 'rb_6', 
    name: 'Pad Thai Chicken', 
    description: 'Stir-fried rice noodles with chicken, egg, peanuts, bean sprouts, and Pad Thai sauce.', 
    price: 145.00, 
    category: 'Rice Bowl',
    discountPercentage: 20,
    isAvailable: true
  },
  { 
    id: 'rb_7', 
    name: 'Pad Thai Seafood', 
    description: 'Stir-fried rice noodles with 3 Shrimps and 3 Squids, egg, peanuts, and Thai sauce.', 
    price: 180.00, 
    category: 'Rice Bowl',
    discountPercentage: 20,
    isAvailable: true
  },

  // --- PLATTER (No Discount) ---
  { 
    id: 'pl_1', 
    name: 'Pad Kratiyam Gai (Garlic Chicken Platter)', 
    description: 'Large 200g serving of chicken in a savory garlic-pepper sauce. (No Rice)', 
    price: 220.00, 
    category: 'Platter',
    discountPercentage: 0,
    isAvailable: true
  },
  { 
    id: 'pl_2', 
    name: 'Pad Krapao Liver/Gizzard', 
    description: 'Chicken liver and gizzard stir-fried with holy basil and chili. (No Rice)', 
    price: 240.00, 
    category: 'Platter',
    discountPercentage: 0,
    isAvailable: true
  },
  { 
    id: 'pl_3', 
    name: 'Pad Krapao Seafood Platter', 
    description: 'Shrimp and squid stir-fried with holy basil and chili. (No Rice)', 
    price: 350.00, 
    category: 'Platter',
    discountPercentage: 0,
    isAvailable: true
  },
  { 
    id: 'pl_4', 
    name: 'Pad Krapao Chicken/Beef Platter', 
    description: 'Large 200g serving of ground meat stir-fried with holy basil and chili. (No Rice)', 
    price: 240.00, 
    category: 'Platter',
    discountPercentage: 0,
    isAvailable: true
  },
  { 
    id: 'pl_5', 
    name: 'Khao Mun Gai/Tod Platter', 
    description: 'Large portion of Steamed or Fried chicken with dipping sauce. (No Rice)', 
    price: 250.00, 
    category: 'Platter',
    discountPercentage: 0,
    isAvailable: true
  },
  { 
    id: 'pl_6', 
    name: 'Pad Pak Luam (Mixed Veggies)', 
    description: 'Mixed vegetables stir-fried with choice of Chicken, Seafood, or Tofu.', 
    price: 230.00, 
    category: 'Platter',
    discountPercentage: 0,
    isAvailable: true
  },
  { 
    id: 'pl_7', 
    name: 'Tom Yum Soup Tale (Big Bowl)', 
    description: 'Large, sour, and spicy clear soup with shrimp, squid, lemongrass, and galangal.', 
    price: 350.00, 
    category: 'Platter',
    discountPercentage: 0,
    isAvailable: true
  },

  // --- ADD ONS (No Discount) ---
  { 
    id: 'ao_1', 
    name: 'Steamed Rice', 
    description: 'Extra portion of steamed fragrant rice.', 
    price: 20.00, 
    category: 'Add-Ons',
    discountPercentage: 0,
    isAvailable: true
  },
  { 
    id: 'ao_2', 
    name: 'Soda Drink', 
    description: 'Standard canned soft drink.', 
    price: 20.00, 
    category: 'Add-Ons',
    discountPercentage: 0,
    isAvailable: true
  },
  { 
    id: 'ao_3', 
    name: 'Bottled Water', 
    description: 'Standard bottled mineral water.', 
    price: 20.00, 
    category: 'Add-Ons',
    discountPercentage: 0,
    isAvailable: true
  },
  { 
    id: 'ao_4', 
    name: 'Thai Chaa (Ice Orange Tea)', 
    description: 'Sweet and creamy Thai iced tea (Cha Yen).', 
    price: 90.00, 
    category: 'Add-Ons',
    discountPercentage: 0,
    isAvailable: true
  },
];

/**
 * Calculates the transaction totals based on item.discountPercentage.
 */
export const calculateTransaction = (cart: CartItem[]): TransactionSummary => {
  let subtotal = 0;
  let discountAmount = 0;

  cart.forEach(item => {
    const itemTotal = item.price * item.quantity;
    subtotal += itemTotal;

    if (item.discountPercentage > 0) {
      discountAmount += itemTotal * (item.discountPercentage / 100);
    }
  });

  return {
    subtotal,
    discountAmount,
    finalTotal: subtotal - discountAmount
  };
};