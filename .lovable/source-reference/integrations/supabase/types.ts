export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      customer_signatures: {
        Row: {
          created_by: string | null;
          duty_id: string;
          id: string;
          image_path: string;
          signed_at: string;
          signer_name: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_by?: string | null;
          duty_id: string;
          id?: string;
          image_path: string;
          signed_at?: string;
          signer_name?: string | null;
        };
        Update: {
          created_by?: string | null;
          duty_id?: string;
          id?: string;
          image_path?: string;
          signed_at?: string;
          signer_name?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "customer_signatures_duty_id_fkey";
            columns: ["duty_id"];
            isOneToOne: true;
            referencedRelation: "duties";
            referencedColumns: ["id"];
          },
        ];
      };
      customers: {
        Row: {
          address: string | null;
          company_name: string;
          contact_number: string | null;
          contact_person: string | null;
          created_at: string;
          email: string | null;
          id: string;
          passenger_mobile: string | null;
          passenger_name: string | null;
        };
        ComputedFields: never;
        Insert: {
          address?: string | null;
          company_name: string;
          contact_number?: string | null;
          contact_person?: string | null;
          created_at?: string;
          email?: string | null;
          id?: string;
          passenger_mobile?: string | null;
          passenger_name?: string | null;
        };
        Update: {
          address?: string | null;
          company_name?: string;
          contact_number?: string | null;
          contact_person?: string | null;
          created_at?: string;
          email?: string | null;
          id?: string;
          passenger_mobile?: string | null;
          passenger_name?: string | null;
        };
        Relationships: [];
      };
      drivers: {
        Row: {
          created_at: string;
          email: string | null;
          full_name: string;
          id: string;
          is_active: boolean;
          license_number: string | null;
          mobile: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email?: string | null;
          full_name: string;
          id?: string;
          is_active?: boolean;
          license_number?: string | null;
          mobile: string;
          user_id?: string | null;
        };
        Update: {
          created_at?: string;
          email?: string | null;
          full_name?: string;
          id?: string;
          is_active?: boolean;
          license_number?: string | null;
          mobile?: string;
          user_id?: string | null;
        };
        Relationships: [];
      };
      duties: {
        Row: {
          actual_end_at: string | null;
          actual_start_at: string | null;
          advance_amount: number | null;
          company_name: string;
          created_at: string;
          customer_id: string | null;
          destination: string;
          driver_id: string | null;
          duty_code: string;
          duty_type: Database["public"]["Enums"]["duty_type"];
          end_date: string;
          end_km: number | null;
          id: string;
          passenger_mobile: string;
          passenger_name: string;
          pickup_location: string;
          reporting_time: string;
          special_instructions: string | null;
          start_date: string;
          start_km: number | null;
          start_latitude: number | null;
          start_longitude: number | null;
          status: Database["public"]["Enums"]["duty_status"];
          updated_at: string;
          vehicle_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          actual_end_at?: string | null;
          actual_start_at?: string | null;
          advance_amount?: number | null;
          company_name: string;
          created_at?: string;
          customer_id?: string | null;
          destination: string;
          driver_id?: string | null;
          duty_code?: string;
          duty_type?: Database["public"]["Enums"]["duty_type"];
          end_date: string;
          end_km?: number | null;
          id?: string;
          passenger_mobile: string;
          passenger_name: string;
          pickup_location: string;
          reporting_time: string;
          special_instructions?: string | null;
          start_date: string;
          start_km?: number | null;
          start_latitude?: number | null;
          start_longitude?: number | null;
          status?: Database["public"]["Enums"]["duty_status"];
          updated_at?: string;
          vehicle_id?: string | null;
        };
        Update: {
          actual_end_at?: string | null;
          actual_start_at?: string | null;
          advance_amount?: number | null;
          company_name?: string;
          created_at?: string;
          customer_id?: string | null;
          destination?: string;
          driver_id?: string | null;
          duty_code?: string;
          duty_type?: Database["public"]["Enums"]["duty_type"];
          end_date?: string;
          end_km?: number | null;
          id?: string;
          passenger_mobile?: string;
          passenger_name?: string;
          pickup_location?: string;
          reporting_time?: string;
          special_instructions?: string | null;
          start_date?: string;
          start_km?: number | null;
          start_latitude?: number | null;
          start_longitude?: number | null;
          status?: Database["public"]["Enums"]["duty_status"];
          updated_at?: string;
          vehicle_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "duties_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "customers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "duties_driver_id_fkey";
            columns: ["driver_id"];
            isOneToOne: false;
            referencedRelation: "drivers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "duties_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "vehicles";
            referencedColumns: ["id"];
          },
        ];
      };
      duty_expenses: {
        Row: {
          created_at: string;
          created_by: string | null;
          description: string | null;
          duty_id: string;
          id: string;
          other_amount: number;
          parking_amount: number;
          receipt_path: string | null;
          toll_amount: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          duty_id: string;
          id?: string;
          other_amount?: number;
          parking_amount?: number;
          receipt_path?: string | null;
          toll_amount?: number;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          duty_id?: string;
          id?: string;
          other_amount?: number;
          parking_amount?: number;
          receipt_path?: string | null;
          toll_amount?: number;
        };
        Relationships: [
          {
            foreignKeyName: "duty_expenses_duty_id_fkey";
            columns: ["duty_id"];
            isOneToOne: false;
            referencedRelation: "duties";
            referencedColumns: ["id"];
          },
        ];
      };
      duty_slips: {
        Row: {
          duty_id: string;
          generated_at: string;
          generated_by: string | null;
          id: string;
          slip_number: string;
        };
        ComputedFields: never;
        Insert: {
          duty_id: string;
          generated_at?: string;
          generated_by?: string | null;
          id?: string;
          slip_number?: string;
        };
        Update: {
          duty_id?: string;
          generated_at?: string;
          generated_by?: string | null;
          id?: string;
          slip_number?: string;
        };
        Relationships: [
          {
            foreignKeyName: "duty_slips_duty_id_fkey";
            columns: ["duty_id"];
            isOneToOne: true;
            referencedRelation: "duties";
            referencedColumns: ["id"];
          },
        ];
      };
      fuel_transactions: {
        Row: {
          amount: number;
          created_at: string;
          created_by: string | null;
          duty_id: string;
          fueled_at: string;
          id: string;
          litres: number;
          receipt_path: string | null;
          station_name: string | null;
          vehicle_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          created_at?: string;
          created_by?: string | null;
          duty_id: string;
          fueled_at?: string;
          id?: string;
          litres: number;
          receipt_path?: string | null;
          station_name?: string | null;
          vehicle_id?: string | null;
        };
        Update: {
          amount?: number;
          created_at?: string;
          created_by?: string | null;
          duty_id?: string;
          fueled_at?: string;
          id?: string;
          litres?: number;
          receipt_path?: string | null;
          station_name?: string | null;
          vehicle_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "fuel_transactions_duty_id_fkey";
            columns: ["duty_id"];
            isOneToOne: false;
            referencedRelation: "duties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fuel_transactions_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "vehicles";
            referencedColumns: ["id"];
          },
        ];
      };
      user_roles: {
        Row: {
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
      vehicles: {
        Row: {
          category: string;
          created_at: string;
          fuel_type: string;
          id: string;
          is_active: boolean;
          model: string;
          registration_number: string;
          seating_capacity: number | null;
        };
        ComputedFields: never;
        Insert: {
          category?: string;
          created_at?: string;
          fuel_type?: string;
          id?: string;
          is_active?: boolean;
          model: string;
          registration_number: string;
          seating_capacity?: number | null;
        };
        Update: {
          category?: string;
          created_at?: string;
          fuel_type?: string;
          id?: string;
          is_active?: boolean;
          model?: string;
          registration_number?: string;
          seating_capacity?: number | null;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      current_driver_id: { Args: Record<PropertyKey, never>; Returns: string };
      generate_duty_slip: {
        Args: { _duty_id: string };
        Returns: {
          duty_id: string;
          generated_at: string;
          generated_by: string | null;
          id: string;
          slip_number: string;
        };
        SetofOptions: {
          from: "*";
          to: "duty_slips";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      start_duty: {
        Args: {
          _duty_id: string;
          _latitude?: number;
          _longitude?: number;
          _start_km: number;
        };
        Returns: {
          actual_end_at: string | null;
          actual_start_at: string | null;
          advance_amount: number | null;
          company_name: string;
          created_at: string;
          customer_id: string | null;
          destination: string;
          driver_id: string | null;
          duty_code: string;
          duty_type: Database["public"]["Enums"]["duty_type"];
          end_date: string;
          end_km: number | null;
          id: string;
          passenger_mobile: string;
          passenger_name: string;
          pickup_location: string;
          reporting_time: string;
          special_instructions: string | null;
          start_date: string;
          start_km: number | null;
          start_latitude: number | null;
          start_longitude: number | null;
          status: Database["public"]["Enums"]["duty_status"];
          updated_at: string;
          vehicle_id: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "duties";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      stop_duty: {
        Args: { _duty_id: string; _end_km: number };
        Returns: {
          actual_end_at: string | null;
          actual_start_at: string | null;
          advance_amount: number | null;
          company_name: string;
          created_at: string;
          customer_id: string | null;
          destination: string;
          driver_id: string | null;
          duty_code: string;
          duty_type: Database["public"]["Enums"]["duty_type"];
          end_date: string;
          end_km: number | null;
          id: string;
          passenger_mobile: string;
          passenger_name: string;
          pickup_location: string;
          reporting_time: string;
          special_instructions: string | null;
          start_date: string;
          start_km: number | null;
          start_latitude: number | null;
          start_longitude: number | null;
          status: Database["public"]["Enums"]["duty_status"];
          updated_at: string;
          vehicle_id: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "duties";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
    };
    Enums: {
      app_role: "admin" | "driver";
      duty_status: "draft" | "upcoming" | "ongoing" | "completed" | "cancelled";
      duty_type: "one_way" | "round_trip" | "local" | "outstation";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "driver"],
      duty_status: ["draft", "upcoming", "ongoing", "completed", "cancelled"],
      duty_type: ["one_way", "round_trip", "local", "outstation"],
    },
  },
} as const;
