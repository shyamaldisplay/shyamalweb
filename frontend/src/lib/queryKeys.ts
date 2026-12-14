export const queryKeys = {
  public: {
    all: ['public'] as const,
    settings: ['public', 'settings'] as const,
    banners: ['public', 'banners'] as const,
    categories: ['public', 'categories'] as const,
    category: (slug: string) => ['public', 'categories', slug] as const,
    products: (params?: Record<string, unknown>) => ['public', 'products', params ?? {}] as const,
    product: (slug: string) => ['public', 'product', slug] as const,
    search: (q: string) => ['public', 'search', q] as const,
  },
  admin: {
    all: ['admin'] as const,
    me: ['admin', 'me'] as const,
    dashboard: ['admin', 'dashboard'] as const,
    dashboardForProfile: (businessProfileId?: string) =>
      ['admin', 'dashboard', businessProfileId || 'all'] as const,
    settings: ['admin', 'settings'] as const,
    businessProfiles: (activeOnly?: boolean) =>
      activeOnly === undefined
        ? (['admin', 'businessProfiles'] as const)
        : (['admin', 'businessProfiles', activeOnly ? 'active' : 'inactive'] as const),
    states: ['admin', 'states'] as const,
    categories: ['admin', 'categories'] as const,
    products: (params?: Record<string, unknown>) => ['admin', 'products', params ?? {}] as const,
    product: (id: string) => ['admin', 'product', id] as const,
    banners: ['admin', 'banners'] as const,
    inquiries: (params?: Record<string, unknown>) => ['admin', 'inquiries', params ?? {}] as const,
    inquiryCounts: ['admin', 'inquiryCounts'] as const,
    customers: (params?: Record<string, unknown>) => ['admin', 'customers', params ?? {}] as const,
    customer: (id: string) => ['admin', 'customer', id] as const,
    invoices: (params?: Record<string, unknown>) => ['admin', 'invoices', params ?? {}] as const,
    invoice: (id: string) => ['admin', 'invoice', id] as const,
    salesReport: (params?: Record<string, unknown>) => ['admin', 'reports', 'sales', params ?? {}] as const,
    gstReport: (params?: Record<string, unknown>) => ['admin', 'reports', 'gst', params ?? {}] as const,
    topProductsReport: (params?: Record<string, unknown>) =>
      ['admin', 'reports', 'topProducts', params ?? {}] as const,
    outstandingReport: ['admin', 'reports', 'outstanding'] as const,
  },
};
