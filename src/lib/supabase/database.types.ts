export type Database = {
  public: {
    Tables: {
      apic_members: {
        Row: { user_id: string; created_at: string; is_active: boolean };
        Insert: { user_id: string; created_at?: string; is_active?: boolean };
        Update: { user_id?: string; created_at?: string; is_active?: boolean };
        Relationships: [];
      };
      locations: {
        Row: { id: string; name: string };
        Insert: { id?: string; name: string };
        Update: { id?: string; name?: string };
        Relationships: [];
      };
      products: {
        Row: {
          id: string;
          name: string;
          created_at: string;
          created_by: string;
        };
        Insert: {
          id?: string;
          name: string;
          created_at?: string;
          created_by: string;
        };
        Update: {
          id?: string;
          name?: string;
          created_at?: string;
          created_by?: string;
        };
        Relationships: [];
      };
      stock_movements: {
        Row: {
          id: string;
          product_id: string;
          location_id: string;
          quantity: number;
          created_at: string;
          created_by: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          location_id: string;
          quantity: number;
          created_at?: string;
          created_by: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          location_id?: string;
          quantity?: number;
          created_at?: string;
          created_by?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      inventory_balances: {
        Row: {
          product_id: string | null;
          product_name: string | null;
          location_id: string | null;
          location_name: string | null;
          quantity: number | null;
        };
        Relationships: [];
      };
    };
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
