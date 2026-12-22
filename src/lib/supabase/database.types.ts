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
      categories: {
        Row: { id: string; name: string };
        Insert: { id?: string; name: string };
        Update: { id?: string; name?: string };
        Relationships: [];
      };
      units: {
        Row: { id: string; name: string; symbol: string };
        Insert: { id?: string; name: string; symbol: string };
        Update: { id?: string; name?: string; symbol?: string };
        Relationships: [];
      };
      products: {
        Row: {
          id: string;
          name: string;
          created_at: string;
          created_by: string;
          apic_code: string | null;
          category_id: string | null;
          unit_id: string | null;
          control_type: string | null;
          minimum_stock: number | null;
          archived_at: string | null;
          description: string | null;
        };
        Insert: {
          id?: string;
          name: string;
          created_at?: string;
          created_by: string;
          apic_code?: string | null;
          category_id?: string | null;
          unit_id?: string | null;
          control_type?: string | null;
          minimum_stock?: number | null;
          archived_at?: string | null;
          description?: string | null;
        };
        Update: {
          id?: string;
          name?: string;
          created_at?: string;
          created_by?: string;
          apic_code?: string | null;
          category_id?: string | null;
          unit_id?: string | null;
          control_type?: string | null;
          minimum_stock?: number | null;
          archived_at?: string | null;
          description?: string | null;
        };
        Relationships: [];
      };
      product_images: {
        Row: { id: string; product_id: string; storage_path: string; is_cover: boolean; created_at: string; created_by: string };
        Insert: { id?: string; product_id: string; storage_path: string; is_cover?: boolean; created_at?: string; created_by: string };
        Update: { id?: string; product_id?: string; storage_path?: string; is_cover?: boolean; created_at?: string; created_by?: string };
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
    Functions: {
      create_product_with_stock: {
        Args: { p_name: string; p_description: string; p_category_id: string | null; p_unit_id: string | null; p_control_type: string; p_minimum_stock: number | null; p_initial: { location_id: string; quantity: number }[] };
        Returns: string;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
