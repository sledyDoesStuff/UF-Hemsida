/**
 * Database types for supabase/migrations (001–003), in the same shape that
 * `supabase gen types typescript` produces. Regenerate with:
 *   npx supabase gen types typescript --project-id <ref> > src/lib/supabase/database.types.ts
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      uf_companies: {
        Row: {
          id: string;
          owner_id: string | null;
          slug: string;
          name: string;
          tagline: string;
          about: string;
          category: string;
          region: string;
          city: string;
          school: string;
          logo_url: string | null;
          cover_url: string | null;
          instagram_url: string | null;
          tiktok_url: string | null;
          linkedin_url: string | null;
          website_url: string | null;
          contact_email: string | null;
          shipping_fee_sek: number;
          is_sustainable: boolean;
          is_featured: boolean;
          is_published: boolean;
          is_verified: boolean;
          school_year: string;
          stripe_account_id: string | null;
          stripe_charges_enabled: boolean;
          stripe_details_submitted: boolean;
          stripe_payouts_enabled: boolean;
          swish_enabled: boolean;
          swish_number: string | null;
          swish_recipient_name: string | null;
          plan: string;
          listing_fee_paid_at: string | null;
          announcement: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          owner_id?: string | null;
          slug: string;
          name: string;
          tagline?: string;
          about?: string;
          category: string;
          region: string;
          city: string;
          school: string;
          logo_url?: string | null;
          cover_url?: string | null;
          instagram_url?: string | null;
          tiktok_url?: string | null;
          linkedin_url?: string | null;
          website_url?: string | null;
          contact_email?: string | null;
          shipping_fee_sek?: number;
          is_sustainable?: boolean;
          is_featured?: boolean;
          is_published?: boolean;
          is_verified?: boolean;
          school_year?: string;
          stripe_account_id?: string | null;
          stripe_charges_enabled?: boolean;
          stripe_details_submitted?: boolean;
          stripe_payouts_enabled?: boolean;
          swish_enabled?: boolean;
          swish_number?: string | null;
          swish_recipient_name?: string | null;
          plan?: string;
          listing_fee_paid_at?: string | null;
          announcement?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["uf_companies"]["Insert"]>;
        Relationships: [];
      };
      products: {
        Row: {
          id: string;
          company_id: string;
          name: string;
          description: string;
          type: string;
          price_sek: number;
          stock: number | null;
          image_url: string | null;
          is_active: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          name: string;
          description?: string;
          type?: string;
          price_sek: number;
          stock?: number | null;
          image_url?: string | null;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["products"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "products_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "uf_companies";
            referencedColumns: ["id"];
          },
        ];
      };
      team_members: {
        Row: {
          id: string;
          company_id: string;
          name: string;
          role: string;
          avatar_url: string | null;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          name: string;
          role: string;
          avatar_url?: string | null;
          sort_order?: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["team_members"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "team_members_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "uf_companies";
            referencedColumns: ["id"];
          },
        ];
      };
      orders: {
        Row: {
          id: string;
          company_id: string;
          buyer_id: string | null;
          status: string;
          payment_method: string;
          swish_reference: string | null;
          buyer_name: string;
          buyer_email: string;
          buyer_phone: string | null;
          delivery_method: string;
          shipping_address: string | null;
          shipping_postal_code: string | null;
          shipping_city: string | null;
          note: string | null;
          subtotal_sek: number;
          shipping_sek: number;
          total_sek: number;
          stripe_checkout_session_id: string | null;
          stripe_payment_intent_id: string | null;
          buyer_confirmed_at: string | null;
          paid_at: string | null;
          shipped_at: string | null;
          cancelled_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          buyer_id?: string | null;
          status?: string;
          payment_method?: string;
          swish_reference?: string | null;
          buyer_name: string;
          buyer_email: string;
          buyer_phone?: string | null;
          delivery_method?: string;
          shipping_address?: string | null;
          shipping_postal_code?: string | null;
          shipping_city?: string | null;
          note?: string | null;
          subtotal_sek: number;
          shipping_sek?: number;
          total_sek: number;
          stripe_checkout_session_id?: string | null;
          stripe_payment_intent_id?: string | null;
          buyer_confirmed_at?: string | null;
          paid_at?: string | null;
          shipped_at?: string | null;
          cancelled_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["orders"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "orders_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "uf_companies";
            referencedColumns: ["id"];
          },
        ];
      };
      order_items: {
        Row: {
          id: string;
          order_id: string;
          product_id: string | null;
          product_name: string;
          product_type: string;
          unit_price_sek: number;
          quantity: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          product_id?: string | null;
          product_name: string;
          product_type?: string;
          unit_price_sek: number;
          quantity: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["order_items"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      messages: {
        Row: {
          id: string;
          company_id: string;
          product_id: string | null;
          sender_name: string;
          sender_email: string;
          body: string;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          product_id?: string | null;
          sender_name: string;
          sender_email: string;
          body: string;
          is_read?: boolean;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["messages"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "messages_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "uf_companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      company_billing: {
        Row: {
          company_id: string;
          stripe_customer_id: string | null;
          stripe_subscription_id: string | null;
          subscription_status: string | null;
          current_period_end: string | null;
          cancel_at_period_end: boolean;
          updated_at: string;
        };
        Insert: {
          company_id: string;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          subscription_status?: string | null;
          current_period_end?: string | null;
          cancel_at_period_end?: boolean;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["company_billing"]["Insert"]>;
        Relationships: [];
      };
      platform_payments: {
        Row: {
          id: string;
          company_id: string;
          kind: string;
          amount_sek: number;
          description: string;
          stripe_reference: string;
          receipt_url: string | null;
          paid_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          kind: string;
          amount_sek: number;
          description: string;
          stripe_reference: string;
          receipt_url?: string | null;
          paid_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["platform_payments"]["Insert"]>;
        Relationships: [];
      };
      fee_swish_requests: {
        Row: {
          id: string;
          company_id: string;
          reference: string;
          amount_sek: number;
          payer_name: string | null;
          status: string;
          note: string | null;
          created_at: string;
          decided_at: string | null;
        };
        Insert: {
          id?: string;
          company_id: string;
          reference: string;
          amount_sek: number;
          payer_name?: string | null;
          status?: string;
          note?: string | null;
          created_at?: string;
          decided_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["fee_swish_requests"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "fee_swish_requests_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "uf_companies";
            referencedColumns: ["id"];
          },
        ];
      };
      storefront_daily_stats: {
        Row: { company_id: string; day: string; views: number; product_clicks: number };
        Insert: { company_id: string; day: string; views?: number; product_clicks?: number };
        Update: Partial<Database["public"]["Tables"]["storefront_daily_stats"]["Insert"]>;
        Relationships: [];
      };
      product_daily_stats: {
        Row: { product_id: string; company_id: string; day: string; clicks: number };
        Insert: { product_id: string; company_id: string; day: string; clicks?: number };
        Update: Partial<Database["public"]["Tables"]["product_daily_stats"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      place_order: {
        Args: { p_company_id: string; p_payment_method: string; p_items: Json; p_customer: Json };
        Returns: Json;
      };
      cancel_order: { Args: { p_order_id: string }; Returns: Json };
      get_order_public: { Args: { p_order_id: string }; Returns: Json };
      mark_swish_sent: { Args: { p_order_id: string }; Returns: boolean };
      hit_rate_limit: { Args: { p_key: string; p_limit: number; p_window_seconds: number }; Returns: boolean };
      is_company_owner: { Args: { p_company_id: string }; Returns: boolean };
      company_accepts_swish: { Args: { p_company_id: string }; Returns: boolean };
      get_own_company: {
        Args: never;
        Returns: Database["public"]["Tables"]["uf_companies"]["Row"][];
        SetofOptions: { from: "*"; to: "uf_companies"; isOneToOne: false; isSetofReturn: true };
      };
      plan_visible_product_limit: { Args: { p_plan: string }; Returns: number };
      record_listing_fee: {
        Args: { p_company_id: string; p_amount_sek: number; p_reference: string; p_receipt_url?: string | null };
        Returns: boolean;
      };
      apply_company_plan: { Args: { p_company_id: string; p_plan: string }; Returns: undefined };
      record_storefront_view: { Args: { p_company_id: string; p_product_id?: string | null }; Returns: undefined };
      submit_fee_swish_request: {
        Args: { p_company_id: string; p_amount_sek: number; p_reference: string; p_payer_name?: string | null };
        Returns: string;
      };
      approve_fee_swish_request: { Args: { p_request_id: string }; Returns: string };
      reject_fee_swish_request: { Args: { p_request_id: string; p_note?: string | null }; Returns: string };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

type PublicSchema = Database["public"];
export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"];
export type TablesInsert<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Update"];
