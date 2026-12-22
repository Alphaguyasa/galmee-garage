// Generated from the live `galmee` schema (Supabase generate_typescript_types).
// Regenerate after any migration; do not edit by hand.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      audit_log: {
        Row: {
          action: string
          after: Json | null
          before: Json | null
          created_at: string
          id: number
          row_id: string | null
          table_name: string | null
          tenant_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          after?: Json | null
          before?: Json | null
          created_at?: string
          id?: never
          row_id?: string | null
          table_name?: string | null
          tenant_id: string
          user_id?: string | null
        }
        Update: {
          action?: string
          after?: Json | null
          before?: Json | null
          created_at?: string
          id?: never
          row_id?: string | null
          table_name?: string | null
          tenant_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "audit_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "audit_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "audit_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "audit_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "audit_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "audit_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "audit_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "audit_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "audit_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      billing_payments: {
        Row: {
          amount: number
          created_at: string
          decided_at: string | null
          decided_by: string | null
          id: string
          method: string
          months: number
          note: string | null
          reference: string
          status: string
          submitted_by: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          method?: string
          months: number
          note?: string | null
          reference: string
          status?: string
          submitted_by: string
          tenant_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          method?: string
          months?: number
          note?: string | null
          reference?: string
          status?: string
          submitted_by?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "billing_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "billing_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "billing_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "billing_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "billing_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "billing_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "billing_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "billing_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "billing_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "billing_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      bookings: {
        Row: {
          created_at: string
          customer_id: string | null
          ends_at: string
          id: string
          notes: string | null
          resource_id: string
          resource_type: string
          starts_at: string
          status: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id?: string | null
          ends_at: string
          id?: string
          notes?: string | null
          resource_id: string
          resource_type: string
          starts_at: string
          status?: string
          tenant_id?: string
        }
        Update: {
          created_at?: string
          customer_id?: string | null
          ends_at?: string
          id?: string
          notes?: string | null
          resource_id?: string
          resource_type?: string
          starts_at?: string
          status?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customer_balances"
            referencedColumns: ["customer_id"]
          },
          {
            foreignKeyName: "bookings_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      branches: {
        Row: {
          address: string | null
          created_at: string
          id: string
          name: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string
          id?: string
          name: string
          tenant_id?: string
        }
        Update: {
          address?: string | null
          created_at?: string
          id?: string
          name?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "branches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "branches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "branches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "branches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "branches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "branches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "branches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "branches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "branches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "branches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "branches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      credit_ledger: {
        Row: {
          amount: number
          created_at: string
          customer_id: string
          due_date: string | null
          id: string
          note: string | null
          ref_id: string | null
          ref_table: string | null
          tenant_id: string
          type: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          customer_id: string
          due_date?: string | null
          id?: string
          note?: string | null
          ref_id?: string | null
          ref_table?: string | null
          tenant_id?: string
          type: string
          user_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          customer_id?: string
          due_date?: string | null
          id?: string
          note?: string | null
          ref_id?: string | null
          ref_table?: string | null
          tenant_id?: string
          type?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "credit_ledger_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customer_balances"
            referencedColumns: ["customer_id"]
          },
          {
            foreignKeyName: "credit_ledger_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_ledger_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "credit_ledger_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "credit_ledger_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "credit_ledger_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "credit_ledger_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "credit_ledger_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "credit_ledger_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "credit_ledger_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "credit_ledger_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_ledger_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "credit_ledger_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      customers: {
        Row: {
          created_at: string
          credit_limit: number | null
          id: string
          name: string
          notes: string | null
          phone: string | null
          telegram_chat_id: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credit_limit?: number | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          telegram_chat_id?: string | null
          tenant_id?: string
        }
        Update: {
          created_at?: string
          credit_limit?: number | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          telegram_chat_id?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      gr_approvals: {
        Row: {
          amount: number
          body: string
          cancelled_at: string | null
          cancelled_by: string | null
          client_ref: string | null
          created_at: string
          created_by: string | null
          created_by_name: string | null
          decided_at: string | null
          id: string
          job_id: string
          labour_id: string | null
          mode: string
          note: string | null
          part_id: string | null
          status: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          body: string
          cancelled_at?: string | null
          cancelled_by?: string | null
          client_ref?: string | null
          created_at?: string
          created_by?: string | null
          created_by_name?: string | null
          decided_at?: string | null
          id?: string
          job_id: string
          labour_id?: string | null
          mode?: string
          note?: string | null
          part_id?: string | null
          status: string
          tenant_id?: string
        }
        Update: {
          amount?: number
          body?: string
          cancelled_at?: string | null
          cancelled_by?: string | null
          client_ref?: string | null
          created_at?: string
          created_by?: string | null
          created_by_name?: string | null
          decided_at?: string | null
          id?: string
          job_id?: string
          labour_id?: string | null
          mode?: string
          note?: string | null
          part_id?: string | null
          status?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gr_approvals_labour_id_fkey"
            columns: ["labour_id"]
            isOneToOne: false
            referencedRelation: "gr_job_labour"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gr_approvals_part_id_fkey"
            columns: ["part_id"]
            isOneToOne: false
            referencedRelation: "gr_job_parts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gr_approvals_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_approvals_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_approvals_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_approvals_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_approvals_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_approvals_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_approvals_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_approvals_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_approvals_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gr_approvals_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_approvals_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_approvals_tenant_id_job_id_fkey"
            columns: ["tenant_id", "job_id"]
            isOneToOne: false
            referencedRelation: "gr_job_cards"
            referencedColumns: ["tenant_id", "id"]
          },
        ]
      }
      gr_bay_bookings: {
        Row: {
          bay_id: string
          cancelled_at: string | null
          cancelled_by: string | null
          created_at: string
          created_by: string | null
          ends_at: string
          id: string
          job_id: string | null
          note: string | null
          starts_at: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          bay_id: string
          cancelled_at?: string | null
          cancelled_by?: string | null
          created_at?: string
          created_by?: string | null
          ends_at: string
          id?: string
          job_id?: string | null
          note?: string | null
          starts_at: string
          tenant_id?: string
        }
        Update: {
          bay_id?: string
          cancelled_at?: string | null
          cancelled_by?: string | null
          created_at?: string
          created_by?: string | null
          ends_at?: string
          id?: string
          job_id?: string | null
          note?: string | null
          starts_at?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gr_bay_bookings_tenant_id_bay_id_fkey"
            columns: ["tenant_id", "bay_id"]
            isOneToOne: false
            referencedRelation: "gr_bays"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "gr_bay_bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_bay_bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_bay_bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_bay_bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_bay_bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_bay_bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_bay_bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_bay_bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_bay_bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gr_bay_bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_bay_bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_bay_bookings_tenant_id_job_id_fkey"
            columns: ["tenant_id", "job_id"]
            isOneToOne: false
            referencedRelation: "gr_job_cards"
            referencedColumns: ["tenant_id", "id"]
          },
        ]
      }
      gr_bays: {
        Row: {
          active: boolean
          created_at: string
          id: string
          name: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          name: string
          tenant_id?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          name?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gr_bays_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_bays_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_bays_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_bays_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_bays_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_bays_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_bays_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_bays_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_bays_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gr_bays_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_bays_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      gr_job_cards: {
        Row: {
          balance: number | null
          client_ref: string | null
          complaint: string
          created_by: string | null
          customer_id: string
          debt_posted: number
          delivered_at: string | null
          id: string
          job_no: number
          labour_total: number
          mechanic_id: string | null
          odometer_km: number | null
          opened_at: string
          paid_total: number
          parts_total: number
          ready_at: string | null
          status: string
          tenant_id: string
          total: number | null
          vehicle_id: string
          work_done: string | null
        }
        ComputedFields: never
        Insert: {
          balance?: never
          client_ref?: string | null
          complaint: string
          created_by?: string | null
          customer_id: string
          debt_posted?: number
          delivered_at?: string | null
          id?: string
          job_no: number
          labour_total?: number
          mechanic_id?: string | null
          odometer_km?: number | null
          opened_at?: string
          paid_total?: number
          parts_total?: number
          ready_at?: string | null
          status?: string
          tenant_id?: string
          total?: never
          vehicle_id: string
          work_done?: string | null
        }
        Update: {
          balance?: never
          client_ref?: string | null
          complaint?: string
          created_by?: string | null
          customer_id?: string
          debt_posted?: number
          delivered_at?: string | null
          id?: string
          job_no?: number
          labour_total?: number
          mechanic_id?: string | null
          odometer_km?: number | null
          opened_at?: string
          paid_total?: number
          parts_total?: number
          ready_at?: string | null
          status?: string
          tenant_id?: string
          total?: never
          vehicle_id?: string
          work_done?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gr_job_cards_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customer_balances"
            referencedColumns: ["customer_id"]
          },
          {
            foreignKeyName: "gr_job_cards_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gr_job_cards_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_cards_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_cards_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_cards_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_cards_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_cards_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_cards_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_cards_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_cards_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gr_job_cards_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_cards_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_cards_tenant_id_mechanic_id_fkey"
            columns: ["tenant_id", "mechanic_id"]
            isOneToOne: false
            referencedRelation: "gr_mechanics"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "gr_job_cards_tenant_id_vehicle_id_fkey"
            columns: ["tenant_id", "vehicle_id"]
            isOneToOne: false
            referencedRelation: "gr_vehicles"
            referencedColumns: ["tenant_id", "id"]
          },
        ]
      }
      gr_job_labour: {
        Row: {
          amount: number
          client_ref: string | null
          created_at: string
          created_by: string | null
          description: string
          id: string
          job_id: string
          mechanic_id: string | null
          reversed_at: string | null
          reversed_by: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          client_ref?: string | null
          created_at?: string
          created_by?: string | null
          description: string
          id?: string
          job_id: string
          mechanic_id?: string | null
          reversed_at?: string | null
          reversed_by?: string | null
          tenant_id?: string
        }
        Update: {
          amount?: number
          client_ref?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          job_id?: string
          mechanic_id?: string | null
          reversed_at?: string | null
          reversed_by?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gr_job_labour_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_labour_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_labour_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_labour_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_labour_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_labour_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_labour_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_labour_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_labour_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gr_job_labour_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_labour_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_labour_tenant_id_job_id_fkey"
            columns: ["tenant_id", "job_id"]
            isOneToOne: false
            referencedRelation: "gr_job_cards"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "gr_job_labour_tenant_id_mechanic_id_fkey"
            columns: ["tenant_id", "mechanic_id"]
            isOneToOne: false
            referencedRelation: "gr_mechanics"
            referencedColumns: ["tenant_id", "id"]
          },
        ]
      }
      gr_job_parts: {
        Row: {
          client_ref: string | null
          cost_set_at: string | null
          cost_set_by: string | null
          created_at: string
          created_by: string | null
          id: string
          item_id: string
          job_id: string
          line_total: number | null
          qty: number
          reversed_at: string | null
          reversed_by: string | null
          tenant_id: string
          unit_cost: number | null
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          client_ref?: string | null
          cost_set_at?: string | null
          cost_set_by?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          item_id: string
          job_id: string
          line_total?: never
          qty: number
          reversed_at?: string | null
          reversed_by?: string | null
          tenant_id?: string
          unit_cost?: number | null
          unit_price: number
        }
        Update: {
          client_ref?: string | null
          cost_set_at?: string | null
          cost_set_by?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          item_id?: string
          job_id?: string
          line_total?: never
          qty?: number
          reversed_at?: string | null
          reversed_by?: string | null
          tenant_id?: string
          unit_cost?: number | null
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "gr_job_parts_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "item_stock"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "gr_job_parts_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gr_job_parts_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "ph_item_expiry"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "gr_job_parts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_parts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_parts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_parts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_parts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_parts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_parts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_parts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_parts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gr_job_parts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_parts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_parts_tenant_id_job_id_fkey"
            columns: ["tenant_id", "job_id"]
            isOneToOne: false
            referencedRelation: "gr_job_cards"
            referencedColumns: ["tenant_id", "id"]
          },
        ]
      }
      gr_job_payments: {
        Row: {
          amount: number
          client_ref: string | null
          created_at: string
          created_by: string | null
          id: string
          job_id: string
          method: Database["public"]["Enums"]["pay_method"]
          payment_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          client_ref?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          job_id: string
          method: Database["public"]["Enums"]["pay_method"]
          payment_id: string
          tenant_id?: string
        }
        Update: {
          amount?: number
          client_ref?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          job_id?: string
          method?: Database["public"]["Enums"]["pay_method"]
          payment_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gr_job_payments_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gr_job_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gr_job_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_payments_tenant_id_job_id_fkey"
            columns: ["tenant_id", "job_id"]
            isOneToOne: false
            referencedRelation: "gr_job_cards"
            referencedColumns: ["tenant_id", "id"]
          },
        ]
      }
      gr_job_photos: {
        Row: {
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          id: string
          job_id: string
          note: string | null
          path: string
          stage: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          job_id: string
          note?: string | null
          path: string
          stage: string
          tenant_id?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          job_id?: string
          note?: string | null
          path?: string
          stage?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gr_job_photos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_photos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_photos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_photos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_photos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_photos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_photos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_photos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_photos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gr_job_photos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_photos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_job_photos_tenant_id_job_id_fkey"
            columns: ["tenant_id", "job_id"]
            isOneToOne: false
            referencedRelation: "gr_job_cards"
            referencedColumns: ["tenant_id", "id"]
          },
        ]
      }
      gr_mechanics: {
        Row: {
          active: boolean
          created_at: string
          id: string
          name: string
          phone: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          name: string
          phone?: string | null
          tenant_id?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          name?: string
          phone?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gr_mechanics_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_mechanics_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_mechanics_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_mechanics_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_mechanics_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_mechanics_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_mechanics_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_mechanics_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_mechanics_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gr_mechanics_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_mechanics_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      gr_service_plans: {
        Row: {
          created_at: string
          every_km: number | null
          every_months: number | null
          id: string
          reminded_at: string | null
          reminded_key: string | null
          tenant_id: string
          updated_at: string
          vehicle_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          every_km?: number | null
          every_months?: number | null
          id?: string
          reminded_at?: string | null
          reminded_key?: string | null
          tenant_id?: string
          updated_at?: string
          vehicle_id: string
        }
        Update: {
          created_at?: string
          every_km?: number | null
          every_months?: number | null
          id?: string
          reminded_at?: string | null
          reminded_key?: string | null
          tenant_id?: string
          updated_at?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gr_service_plans_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_service_plans_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_service_plans_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_service_plans_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_service_plans_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_service_plans_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_service_plans_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_service_plans_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_service_plans_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gr_service_plans_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_service_plans_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_service_plans_tenant_id_vehicle_id_fkey"
            columns: ["tenant_id", "vehicle_id"]
            isOneToOne: true
            referencedRelation: "gr_vehicles"
            referencedColumns: ["tenant_id", "id"]
          },
        ]
      }
      gr_status_links: {
        Row: {
          created_at: string
          created_by: string | null
          garage_name: string
          garage_phone: string | null
          id: string
          job_id: string
          plate: string
          revoked_at: string | null
          tenant_id: string
          token: string
          vehicle_label: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          garage_name?: string
          garage_phone?: string | null
          id?: string
          job_id: string
          plate?: string
          revoked_at?: string | null
          tenant_id?: string
          token?: string
          vehicle_label?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          garage_name?: string
          garage_phone?: string | null
          id?: string
          job_id?: string
          plate?: string
          revoked_at?: string | null
          tenant_id?: string
          token?: string
          vehicle_label?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gr_status_links_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_status_links_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_status_links_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_status_links_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_status_links_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_status_links_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_status_links_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_status_links_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_status_links_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gr_status_links_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_status_links_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_status_links_tenant_id_job_id_fkey"
            columns: ["tenant_id", "job_id"]
            isOneToOne: false
            referencedRelation: "gr_job_cards"
            referencedColumns: ["tenant_id", "id"]
          },
        ]
      }
      gr_vehicles: {
        Row: {
          color: string | null
          created_at: string
          customer_id: string | null
          id: string
          make: string | null
          model: string | null
          notes: string | null
          plate: string
          plate_key: string | null
          tenant_id: string
          year: number | null
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string
          customer_id?: string | null
          id?: string
          make?: string | null
          model?: string | null
          notes?: string | null
          plate: string
          plate_key?: never
          tenant_id?: string
          year?: number | null
        }
        Update: {
          color?: string | null
          created_at?: string
          customer_id?: string | null
          id?: string
          make?: string | null
          model?: string | null
          notes?: string | null
          plate?: string
          plate_key?: never
          tenant_id?: string
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "gr_vehicles_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customer_balances"
            referencedColumns: ["customer_id"]
          },
          {
            foreignKeyName: "gr_vehicles_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gr_vehicles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_vehicles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_vehicles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_vehicles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_vehicles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_vehicles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_vehicles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_vehicles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_vehicles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gr_vehicles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_vehicles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      items: {
        Row: {
          active: boolean
          category: string | null
          cost: number
          created_at: string
          id: string
          name_am: string | null
          name_en: string
          name_om: string | null
          price: number
          reorder_level: number
          sku: string | null
          tenant_id: string
          tracks_expiry: boolean
          unit: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category?: string | null
          cost?: number
          created_at?: string
          id?: string
          name_am?: string | null
          name_en: string
          name_om?: string | null
          price?: number
          reorder_level?: number
          sku?: string | null
          tenant_id?: string
          tracks_expiry?: boolean
          unit?: string
        }
        Update: {
          active?: boolean
          category?: string | null
          cost?: number
          created_at?: string
          id?: string
          name_am?: string | null
          name_en?: string
          name_om?: string | null
          price?: number
          reorder_level?: number
          sku?: string | null
          tenant_id?: string
          tracks_expiry?: boolean
          unit?: string
        }
        Relationships: [
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      notifications: {
        Row: {
          attempts: number
          body: string
          channel: string
          claimed_until: string | null
          class: string
          created_at: string
          folded_into: string | null
          id: string
          kind: string
          last_error: string | null
          payload: Json | null
          persona: string | null
          retry_at: string | null
          sent_at: string | null
          status: string
          tenant_id: string
          to_addr: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          body: string
          channel: string
          claimed_until?: string | null
          class?: string
          created_at?: string
          folded_into?: string | null
          id?: string
          kind?: string
          last_error?: string | null
          payload?: Json | null
          persona?: string | null
          retry_at?: string | null
          sent_at?: string | null
          status?: string
          tenant_id?: string
          to_addr: string
        }
        Update: {
          attempts?: number
          body?: string
          channel?: string
          claimed_until?: string | null
          class?: string
          created_at?: string
          folded_into?: string | null
          id?: string
          kind?: string
          last_error?: string | null
          payload?: Json | null
          persona?: string | null
          retry_at?: string | null
          sent_at?: string | null
          status?: string
          tenant_id?: string
          to_addr?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_folded_into_fkey"
            columns: ["folded_into"]
            isOneToOne: false
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "notifications_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "notifications_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "notifications_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "notifications_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "notifications_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "notifications_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "notifications_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "notifications_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "notifications_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          client_ref: string | null
          created_at: string
          customer_id: string | null
          id: string
          method: Database["public"]["Enums"]["pay_method"]
          ref_id: string | null
          ref_table: string | null
          reference: string | null
          tenant_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          client_ref?: string | null
          created_at?: string
          customer_id?: string | null
          id?: string
          method?: Database["public"]["Enums"]["pay_method"]
          ref_id?: string | null
          ref_table?: string | null
          reference?: string | null
          tenant_id?: string
          user_id?: string | null
        }
        Update: {
          amount?: number
          client_ref?: string | null
          created_at?: string
          customer_id?: string | null
          id?: string
          method?: Database["public"]["Enums"]["pay_method"]
          ref_id?: string | null
          ref_table?: string | null
          reference?: string | null
          tenant_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customer_balances"
            referencedColumns: ["customer_id"]
          },
          {
            foreignKeyName: "payments_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      profiles: {
        Row: {
          active: boolean
          created_at: string
          full_name: string
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
          sessions_revoked_at: string | null
          tenant_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          full_name: string
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          sessions_revoked_at?: string | null
          tenant_id: string
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          full_name?: string
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          sessions_revoked_at?: string | null
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      sale_lines: {
        Row: {
          id: string
          item_id: string
          price: number
          qty: number
          sale_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          item_id: string
          price: number
          qty: number
          sale_id: string
          tenant_id?: string
        }
        Update: {
          id?: string
          item_id?: string
          price?: number
          qty?: number
          sale_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sale_lines_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "item_stock"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "sale_lines_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_lines_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "ph_item_expiry"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "sale_lines_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_lines_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sale_lines_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sale_lines_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sale_lines_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sale_lines_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sale_lines_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sale_lines_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sale_lines_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sale_lines_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_lines_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sale_lines_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      sales: {
        Row: {
          client_ref: string | null
          created_at: string
          customer_id: string | null
          id: string
          method: Database["public"]["Enums"]["pay_method"] | null
          paid: number
          staff_id: string | null
          tenant_id: string
          total: number
        }
        ComputedFields: never
        Insert: {
          client_ref?: string | null
          created_at?: string
          customer_id?: string | null
          id?: string
          method?: Database["public"]["Enums"]["pay_method"] | null
          paid?: number
          staff_id?: string | null
          tenant_id?: string
          total?: number
        }
        Update: {
          client_ref?: string | null
          created_at?: string
          customer_id?: string | null
          id?: string
          method?: Database["public"]["Enums"]["pay_method"] | null
          paid?: number
          staff_id?: string | null
          tenant_id?: string
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "sales_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customer_balances"
            referencedColumns: ["customer_id"]
          },
          {
            foreignKeyName: "sales_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sales_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sales_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sales_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sales_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sales_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sales_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sales_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sales_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sales_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      stock_batches: {
        Row: {
          batch_no: string | null
          cost: number
          expiry_date: string | null
          id: string
          item_id: string
          qty: number
          received_at: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          batch_no?: string | null
          cost?: number
          expiry_date?: string | null
          id?: string
          item_id: string
          qty?: number
          received_at?: string
          tenant_id?: string
        }
        Update: {
          batch_no?: string | null
          cost?: number
          expiry_date?: string | null
          id?: string
          item_id?: string
          qty?: number
          received_at?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_batches_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "item_stock"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "stock_batches_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_batches_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "ph_item_expiry"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "stock_batches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_batches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_batches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_batches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_batches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_batches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_batches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_batches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_batches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_batches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_batches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      stock_movements: {
        Row: {
          batch_id: string | null
          created_at: string
          id: string
          item_id: string
          qty: number
          reason: string | null
          ref_id: string | null
          ref_table: string | null
          tenant_id: string
          type: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          batch_id?: string | null
          created_at?: string
          id?: string
          item_id: string
          qty: number
          reason?: string | null
          ref_id?: string | null
          ref_table?: string | null
          tenant_id?: string
          type: string
          user_id?: string | null
        }
        Update: {
          batch_id?: string | null
          created_at?: string
          id?: string
          item_id?: string
          qty?: number
          reason?: string | null
          ref_id?: string | null
          ref_table?: string | null
          tenant_id?: string
          type?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "stock_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "item_stock"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "stock_movements_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "ph_item_expiry"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "stock_movements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_movements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_movements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_movements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_movements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_movements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_movements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_movements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_movements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_movements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          canceled_at: string | null
          exempt: boolean
          grace_days: number
          monthly_fee: number | null
          paid_until: string | null
          plan: string
          setup_fee: number | null
          tenant_id: string
          trial_days: number
          trial_started_on: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          canceled_at?: string | null
          exempt?: boolean
          grace_days?: number
          monthly_fee?: number | null
          paid_until?: string | null
          plan?: string
          setup_fee?: number | null
          tenant_id: string
          trial_days?: number
          trial_started_on?: string
          updated_at?: string
        }
        Update: {
          canceled_at?: string | null
          exempt?: boolean
          grace_days?: number
          monthly_fee?: number | null
          paid_until?: string | null
          plan?: string
          setup_fee?: number | null
          tenant_id?: string
          trial_days?: number
          trial_started_on?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "subscriptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "subscriptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "subscriptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "subscriptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "subscriptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "subscriptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "subscriptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "subscriptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "subscriptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      tenants: {
        Row: {
          address: string | null
          created_at: string
          default_lang: string
          id: string
          logo_url: string | null
          name: string
          phone: string | null
          status: string
          vertical: Database["public"]["Enums"]["vertical"]
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string
          default_lang?: string
          id?: string
          logo_url?: string | null
          name: string
          phone?: string | null
          status?: string
          vertical: Database["public"]["Enums"]["vertical"]
        }
        Update: {
          address?: string | null
          created_at?: string
          default_lang?: string
          id?: string
          logo_url?: string | null
          name?: string
          phone?: string | null
          status?: string
          vertical?: Database["public"]["Enums"]["vertical"]
        }
        Relationships: []
      }
    }
    Views: {
      customer_balances: {
        Row: {
          balance: number | null
          credit_limit: number | null
          customer_id: string | null
          name: string | null
          oldest_debt_at: string | null
          phone: string | null
          tenant_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      gr_owner_summary: {
        Row: {
          attention_count: number | null
          cash_total: number | null
          credit_total: number | null
          day: string | null
          extra: Json | null
          owed_total: number | null
          sales_total: number | null
          tenant_id: string | null
          tx_count: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      gr_service_due: {
        Row: {
          current_km: number | null
          customer_id: string | null
          customer_name: string | null
          every_km: number | null
          every_months: number | null
          last_date: string | null
          last_km: number | null
          next_date: string | null
          next_km: number | null
          phone: string | null
          plan_id: string | null
          plate: string | null
          reminded_at: string | null
          reminded_key: string | null
          tenant_id: string | null
          vehicle_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "gr_service_plans_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_service_plans_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_service_plans_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_service_plans_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_service_plans_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_service_plans_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_service_plans_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_service_plans_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_service_plans_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gr_service_plans_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_service_plans_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "gr_service_plans_tenant_id_vehicle_id_fkey"
            columns: ["tenant_id", "vehicle_id"]
            isOneToOne: true
            referencedRelation: "gr_vehicles"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "gr_vehicles_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customer_balances"
            referencedColumns: ["customer_id"]
          },
          {
            foreignKeyName: "gr_vehicles_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      item_stock: {
        Row: {
          item_id: string | null
          name_am: string | null
          name_en: string | null
          name_om: string | null
          next_expiry: string | null
          qty_on_hand: number | null
          reorder_level: number | null
          tenant_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
    }
    Functions: {
      adjust_stock: {
        Args: { p_batch: string; p_new_qty: number; p_reason: string }
        Returns: undefined
      }
      billing_decide_payment: {
        Args: { p_approve: boolean; p_id: string; p_note?: string }
        Returns: string
      }
      billing_status: {
        Args: Record<PropertyKey, never>
        Returns: {
          days_left: number
          grace_days: number
          paid_until: string
          plan: string
          status: string
        }[]
      }
      billing_submit_payment: {
        Args: { p_amount: number; p_months: number; p_reference: string }
        Returns: string
      }
      create_tenant: {
        Args: {
          p_full_name: string
          p_lang?: string
          p_name: string
          p_phone: string
          p_vertical: Database["public"]["Enums"]["vertical"]
        }
        Returns: string
      }
      gr_add_job_photo: {
        Args: {
          p_job: string
          p_note?: string
          p_path: string
          p_stage: string
        }
        Returns: string
      }
      gr_add_labour: {
        Args: {
          p_amount: number
          p_client_ref?: string
          p_description: string
          p_job: string
          p_mechanic?: string
        }
        Returns: string
      }
      gr_add_part: {
        Args: {
          p_client_ref?: string
          p_item: string
          p_job: string
          p_qty: number
          p_unit_price?: number
        }
        Returns: string
      }
      gr_book_bay: {
        Args: {
          p_bay: string
          p_ends: string
          p_job?: string
          p_note?: string
          p_starts: string
        }
        Returns: string
      }
      gr_cancel_approval: { Args: { p_approval: string }; Returns: undefined }
      gr_cancel_bay_booking: { Args: { p_id: string }; Returns: undefined }
      gr_daily_report: {
        Args: { p_from: string; p_to: string }
        Returns: {
          collected: number
          day: string
          jobs_delivered: number
          labour: number
          parts: number
        }[]
      }
      gr_delete_job_photo: { Args: { p_photo: string }; Returns: string }
      gr_demo_reset: { Args: Record<PropertyKey, never>; Returns: number }
      gr_import_vehicle: {
        Args: {
          p_color?: string
          p_customer_name: string
          p_customer_phone?: string
          p_make?: string
          p_model?: string
          p_plate: string
          p_year?: number
        }
        Returns: string
      }
      gr_labour_by_mechanic: {
        Args: { p_from: string; p_to: string }
        Returns: {
          jobs: number
          labour: number
          mechanic_id: string
          mechanic_name: string
        }[]
      }
      gr_link_approval: {
        Args: { p_approval: string; p_labour?: string; p_part?: string }
        Returns: undefined
      }
      gr_load_demo_data: { Args: Record<PropertyKey, never>; Returns: number }
      gr_log_approval: {
        Args: {
          p_amount: number
          p_approved: boolean
          p_body: string
          p_client_ref?: string
          p_job: string
          p_note: string
        }
        Returns: string
      }
      gr_open_job: {
        Args: {
          p_client_ref?: string
          p_complaint: string
          p_customer?: string
          p_customer_name?: string
          p_customer_phone?: string
          p_make?: string
          p_mechanic?: string
          p_model?: string
          p_odometer?: number
          p_plate: string
        }
        Returns: string
      }
      gr_pay_job: {
        Args: {
          p_amount: number
          p_client_ref?: string
          p_job: string
          p_method?: Database["public"]["Enums"]["pay_method"]
          p_reference?: string
        }
        Returns: string
      }
      gr_queue_service_reminders: { Args: { p_days?: number }; Returns: number }
      gr_reverse_labour: { Args: { p_labour: string }; Returns: undefined }
      gr_reverse_part: { Args: { p_part: string }; Returns: undefined }
      gr_set_part_cost: {
        Args: { p_cost: number; p_part: string }
        Returns: undefined
      }
      gr_set_status: {
        Args: { p_due?: string; p_job: string; p_status: string }
        Returns: undefined
      }
      gr_update_job: {
        Args: {
          p_job: string
          p_mechanic?: string
          p_odometer?: number
          p_work_done?: string
        }
        Returns: undefined
      }
      receive_stock: {
        Args: {
          p_batch?: string
          p_cost: number
          p_expiry?: string
          p_item: string
          p_qty: number
        }
        Returns: string
      }
      record_repayment: {
        Args: {
          p_amount: number
          p_client_ref?: string
          p_customer: string
          p_method?: Database["public"]["Enums"]["pay_method"]
          p_reference?: string
        }
        Returns: string
      }
      record_sale: {
        Args: {
          p_client_ref?: string
          p_customer?: string
          p_due?: string
          p_lines: Json
          p_method?: Database["public"]["Enums"]["pay_method"]
          p_paid?: number
        }
        Returns: string
      }
    }
    Enums: {
      pay_method: "cash" | "telebirr" | "cbe_birr" | "chapa" | "bank" | "other"
      user_role: "owner" | "manager" | "staff"
      vertical:
        | "clinic"
        | "pharmacy"
        | "school"
        | "hotel"
        | "garage"
        | "wholesale"
        | "transport"
        | "coffee"
        | "driving"
        | "rentals"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      pay_method: ["cash", "telebirr", "cbe_birr", "chapa", "bank", "other"],
      user_role: ["owner", "manager", "staff"],
      vertical: [
        "clinic",
        "pharmacy",
        "school",
        "hotel",
        "garage",
        "wholesale",
        "transport",
        "coffee",
        "driving",
        "rentals",
      ],
    },
  },
} as const
