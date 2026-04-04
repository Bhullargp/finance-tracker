// Client-safe — no server imports
export const CATEGORIES = [
  // Business
  { value: 'truck_fuel',         label: '🚛 Truck Fuel',           scope: 'business', hst: true  },
  { value: 'truck_maintenance',  label: '🔧 Truck Maintenance',    scope: 'business', hst: true  },
  { value: 'business_meal',      label: '🍽️ Business Meal',        scope: 'business', hst: true  },
  { value: 'phone_internet',     label: '📱 Phone & Internet',     scope: 'business', hst: true  },
  { value: 'insurance',          label: '🛡️ Insurance',            scope: 'business', hst: false },
  { value: 'permits_licenses',   label: '📋 Permits & Licenses',   scope: 'business', hst: false },
  { value: 'tolls_parking',      label: '🅿️ Tolls & Parking',      scope: 'business', hst: true  },
  { value: 'professional_fees',  label: '👨‍💼 Professional Fees',   scope: 'business', hst: true  },
  { value: 'office_supplies',    label: '📦 Office & Supplies',    scope: 'business', hst: true  },
  { value: 'freight_courier',    label: '🚚 Freight & Courier',    scope: 'business', hst: true  },
  { value: 'other_business',     label: '💼 Other Business',       scope: 'business', hst: true  },
  // Personal
  { value: 'grocery',            label: '🛒 Grocery',              scope: 'personal', hst: false },
  { value: 'restaurant',         label: '🍕 Restaurant',           scope: 'personal', hst: true  },
  { value: 'home_utilities',     label: '🏠 Home & Utilities',     scope: 'personal', hst: true  },
  { value: 'health_medical',     label: '❤️ Health & Medical',     scope: 'personal', hst: false },
  { value: 'entertainment',      label: '🎉 Entertainment',        scope: 'personal', hst: true  },
  { value: 'shopping',           label: '🛍️ Shopping',             scope: 'personal', hst: true  },
  { value: 'pharmacy',           label: '💊 Pharmacy',             scope: 'personal', hst: false },
  { value: 'personal_travel',    label: '✈️ Travel (Personal)',    scope: 'personal', hst: true  },
  { value: 'other_personal',     label: '🏷️ Other Personal',       scope: 'personal', hst: false },
  // Financial
  { value: 'credit_payment',     label: '💳 Credit Card Payment',  scope: 'financial', hst: false },
  { value: 'bank_transfer',      label: '🏦 Bank Transfer',        scope: 'financial', hst: false },
  { value: 'income',             label: '📥 Income / Deposit',     scope: 'income',    hst: false },
  { value: 'cash_withdrawal',    label: '💸 Cash Withdrawal',      scope: 'financial', hst: false },
] as const;

export type CategoryValue = typeof CATEGORIES[number]['value'];
