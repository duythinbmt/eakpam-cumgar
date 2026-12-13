export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      announcements: {
        Row: {
          body: string | null;
          created_at: string | null;
          id: string;
          is_pinned: boolean;
          team_id: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          body?: string | null;
          created_at?: string | null;
          id?: string;
          is_pinned?: boolean;
          team_id: string;
          title: string;
        };
        Update: {
          body?: string | null;
          created_at?: string | null;
          id?: string;
          is_pinned?: boolean;
          team_id?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "announcements_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
      audit_log: {
        Row: {
          action: string;
          actor_email: string | null;
          created_at: string | null;
          diff: Json | null;
          entity_id: string | null;
          id: number;
          team_id: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_email?: string | null;
          created_at?: string | null;
          diff?: Json | null;
          entity_id?: string | null;
          id?: never;
          team_id: string;
        };
        Update: {
          action?: string;
          actor_email?: string | null;
          created_at?: string | null;
          diff?: Json | null;
          entity_id?: string | null;
          id?: never;
          team_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "audit_log_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
      bank_accounts: {
        Row: {
          account_name: string | null;
          account_no: string;
          bin: string;
          created_at: string;
          id: string;
          is_default: boolean;
          label: string | null;
          team_id: string;
        };
        ComputedFields: never;
        Insert: {
          account_name?: string | null;
          account_no: string;
          bin: string;
          created_at?: string;
          id?: string;
          is_default?: boolean;
          label?: string | null;
          team_id: string;
        };
        Update: {
          account_name?: string | null;
          account_no?: string;
          bin?: string;
          created_at?: string;
          id?: string;
          is_default?: boolean;
          label?: string | null;
          team_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "bank_accounts_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
      kits: {
        Row: {
          created_at: string | null;
          description: string | null;
          id: string;
          image_path: string | null;
          kind: Database["public"]["Enums"]["kit_kind"];
          name: string;
          number_color: string;
          pattern: Database["public"]["Enums"]["kit_pattern"];
          primary_color: string;
          season_label: string | null;
          secondary_color: string;
          sort_order: number | null;
          team_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          description?: string | null;
          id?: string;
          image_path?: string | null;
          kind?: Database["public"]["Enums"]["kit_kind"];
          name: string;
          number_color?: string;
          pattern?: Database["public"]["Enums"]["kit_pattern"];
          primary_color: string;
          season_label?: string | null;
          secondary_color: string;
          sort_order?: number | null;
          team_id: string;
        };
        Update: {
          created_at?: string | null;
          description?: string | null;
          id?: string;
          image_path?: string | null;
          kind?: Database["public"]["Enums"]["kit_kind"];
          name?: string;
          number_color?: string;
          pattern?: Database["public"]["Enums"]["kit_pattern"];
          primary_color?: string;
          season_label?: string | null;
          secondary_color?: string;
          sort_order?: number | null;
          team_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "kits_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
      lineup_slots: {
        Row: {
          guest_name: string | null;
          id: string;
          is_bench: boolean;
          jersey_number: number | null;
          lineup_id: string;
          player_id: string | null;
          slot_key: string;
        };
        ComputedFields: never;
        Insert: {
          guest_name?: string | null;
          id?: string;
          is_bench?: boolean;
          jersey_number?: number | null;
          lineup_id: string;
          player_id?: string | null;
          slot_key: string;
        };
        Update: {
          guest_name?: string | null;
          id?: string;
          is_bench?: boolean;
          jersey_number?: number | null;
          lineup_id?: string;
          player_id?: string | null;
          slot_key?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lineup_slots_lineup_id_fkey";
            columns: ["lineup_id"];
            isOneToOne: false;
            referencedRelation: "lineups";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lineup_slots_player_id_fkey";
            columns: ["player_id"];
            isOneToOne: false;
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
        ];
      };
      lineups: {
        Row: {
          created_at: string | null;
          field_type: number;
          formation: string;
          id: string;
          is_template: boolean;
          kit_id: string | null;
          match_id: string | null;
          name: string;
          team_id: string;
          updated_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          field_type: number;
          formation: string;
          id?: string;
          is_template?: boolean;
          kit_id?: string | null;
          match_id?: string | null;
          name: string;
          team_id: string;
          updated_at?: string | null;
        };
        Update: {
          created_at?: string | null;
          field_type?: number;
          formation?: string;
          id?: string;
          is_template?: boolean;
          kit_id?: string | null;
          match_id?: string | null;
          name?: string;
          team_id?: string;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "lineups_kit_id_fkey";
            columns: ["kit_id"];
            isOneToOne: false;
            referencedRelation: "kits";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lineups_match_id_fkey";
            columns: ["match_id"];
            isOneToOne: true;
            referencedRelation: "matches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lineups_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
      match_participants: {
        Row: {
          amount_due: number;
          amount_overridden: boolean;
          goals: number;
          guest_name: string | null;
          id: string;
          is_paid: boolean;
          jersey_number: number | null;
          match_id: string;
          paid_at: string | null;
          payment_note: string | null;
          player_id: string | null;
          share_pct: number | null;
          side: string | null;
          team_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount_due?: number;
          amount_overridden?: boolean;
          goals?: number;
          guest_name?: string | null;
          id?: string;
          is_paid?: boolean;
          jersey_number?: number | null;
          match_id: string;
          paid_at?: string | null;
          payment_note?: string | null;
          player_id?: string | null;
          share_pct?: number | null;
          side?: string | null;
          team_id: string;
        };
        Update: {
          amount_due?: number;
          amount_overridden?: boolean;
          goals?: number;
          guest_name?: string | null;
          id?: string;
          is_paid?: boolean;
          jersey_number?: number | null;
          match_id?: string;
          paid_at?: string | null;
          payment_note?: string | null;
          player_id?: string | null;
          share_pct?: number | null;
          side?: string | null;
          team_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "match_participants_match_id_fkey";
            columns: ["match_id"];
            isOneToOne: false;
            referencedRelation: "matches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "match_participants_player_id_fkey";
            columns: ["player_id"];
            isOneToOne: false;
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "match_participants_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
      matches: {
        Row: {
          cost_breakdown: NonNullable<Json>;
          created_at: string | null;
          created_by: string | null;
          field_type: number;
          goals_against: number;
          goals_for: number;
          id: string;
          bank_account_id: string | null;
          kit_id: string | null;
          mvp_participant_id: string | null;
          note: string | null;
          opponent_name: string | null;
          opponent_own_goals: number;
          played_at: string;
          rounding_step: number;
          season_id: string | null;
          side_a_name: string | null;
          side_b_name: string | null;
          status: Database["public"]["Enums"]["match_status"];
          team_id: string;
          total_cost: number;
          type: Database["public"]["Enums"]["match_type"];
          updated_at: string | null;
          venue: string | null;
        };
        ComputedFields: never;
        Insert: {
          cost_breakdown?: NonNullable<Json>;
          created_at?: string | null;
          created_by?: string | null;
          field_type: number;
          goals_against?: number;
          goals_for?: number;
          id?: string;
          bank_account_id?: string | null;
          kit_id?: string | null;
          mvp_participant_id?: string | null;
          note?: string | null;
          opponent_name?: string | null;
          opponent_own_goals?: number;
          played_at?: string;
          rounding_step?: number;
          season_id?: string | null;
          side_a_name?: string | null;
          side_b_name?: string | null;
          status?: Database["public"]["Enums"]["match_status"];
          team_id: string;
          total_cost?: number;
          type?: Database["public"]["Enums"]["match_type"];
          updated_at?: string | null;
          venue?: string | null;
        };
        Update: {
          cost_breakdown?: NonNullable<Json>;
          created_at?: string | null;
          created_by?: string | null;
          field_type?: number;
          goals_against?: number;
          goals_for?: number;
          id?: string;
          bank_account_id?: string | null;
          kit_id?: string | null;
          mvp_participant_id?: string | null;
          note?: string | null;
          opponent_name?: string | null;
          opponent_own_goals?: number;
          played_at?: string;
          rounding_step?: number;
          season_id?: string | null;
          side_a_name?: string | null;
          side_b_name?: string | null;
          status?: Database["public"]["Enums"]["match_status"];
          team_id?: string;
          total_cost?: number;
          type?: Database["public"]["Enums"]["match_type"];
          updated_at?: string | null;
          venue?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "matches_bank_account_fk";
            columns: ["bank_account_id", "team_id"];
            isOneToOne: false;
            referencedRelation: "bank_accounts";
            referencedColumns: ["id", "team_id"];
          },
          {
            foreignKeyName: "matches_kit_id_fkey";
            columns: ["kit_id"];
            isOneToOne: false;
            referencedRelation: "kits";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "matches_mvp_fk";
            columns: ["mvp_participant_id"];
            isOneToOne: false;
            referencedRelation: "match_participants";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "matches_season_id_fkey";
            columns: ["season_id"];
            isOneToOne: false;
            referencedRelation: "seasons";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "matches_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
      platform_admins: {
        Row: {
          email: string;
        };
        ComputedFields: never;
        Insert: {
          email: string;
        };
        Update: {
          email?: string;
        };
        Relationships: [];
      };
      players: {
        Row: {
          avatar_path: string | null;
          birth_year: number | null;
          origin: string | null;
          created_at: string | null;
          display_name: string | null;
          full_name: string;
          id: string;
          jersey_number: number | null;
          joined_on: string;
          left_on: string | null;
          position: Database["public"]["Enums"]["player_pos"] | null;
          preferred_foot: Database["public"]["Enums"]["foot"] | null;
          status: Database["public"]["Enums"]["player_status"];
          team_id: string;
          updated_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          avatar_path?: string | null;
          birth_year?: number | null;
          origin?: string | null;
          created_at?: string | null;
          display_name?: string | null;
          full_name: string;
          id?: string;
          jersey_number?: number | null;
          joined_on?: string;
          left_on?: string | null;
          position?: Database["public"]["Enums"]["player_pos"] | null;
          preferred_foot?: Database["public"]["Enums"]["foot"] | null;
          status?: Database["public"]["Enums"]["player_status"];
          team_id: string;
          updated_at?: string | null;
        };
        Update: {
          avatar_path?: string | null;
          birth_year?: number | null;
          origin?: string | null;
          created_at?: string | null;
          display_name?: string | null;
          full_name?: string;
          id?: string;
          jersey_number?: number | null;
          joined_on?: string;
          left_on?: string | null;
          position?: Database["public"]["Enums"]["player_pos"] | null;
          preferred_foot?: Database["public"]["Enums"]["foot"] | null;
          status?: Database["public"]["Enums"]["player_status"];
          team_id?: string;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "players_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
      seasons: {
        Row: {
          created_at: string | null;
          ends_on: string | null;
          id: string;
          name: string;
          starts_on: string;
          team_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          ends_on?: string | null;
          id?: string;
          name: string;
          starts_on: string;
          team_id: string;
        };
        Update: {
          created_at?: string | null;
          ends_on?: string | null;
          id?: string;
          name?: string;
          starts_on?: string;
          team_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "seasons_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
      team_admins: {
        Row: {
          created_at: string | null;
          email: string;
          role: Database["public"]["Enums"]["admin_role"];
          team_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          email: string;
          role?: Database["public"]["Enums"]["admin_role"];
          team_id: string;
        };
        Update: {
          created_at?: string | null;
          email?: string;
          role?: Database["public"]["Enums"]["admin_role"];
          team_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "team_admins_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
      teams: {
        Row: {
          bank_account_name: string | null;
          bank_account_no: string | null;
          bank_bin: string | null;
          created_at: string | null;
          default_field_type: number | null;
          default_kit_id: string | null;
          founded_year: number | null;
          home_city: string | null;
          id: string;
          logo_path: string | null;
          motto: string | null;
          name: string;
          primary_color: string | null;
          rounding_step: number;
          secondary_color: string | null;
          short_name: string | null;
          slug: string;
        };
        ComputedFields: never;
        Insert: {
          bank_account_name?: string | null;
          bank_account_no?: string | null;
          bank_bin?: string | null;
          created_at?: string | null;
          default_field_type?: number | null;
          default_kit_id?: string | null;
          founded_year?: number | null;
          home_city?: string | null;
          id?: string;
          logo_path?: string | null;
          motto?: string | null;
          name: string;
          primary_color?: string | null;
          rounding_step?: number;
          secondary_color?: string | null;
          short_name?: string | null;
          slug: string;
        };
        Update: {
          bank_account_name?: string | null;
          bank_account_no?: string | null;
          bank_bin?: string | null;
          created_at?: string | null;
          default_field_type?: number | null;
          default_kit_id?: string | null;
          founded_year?: number | null;
          home_city?: string | null;
          id?: string;
          logo_path?: string | null;
          motto?: string | null;
          name?: string;
          primary_color?: string | null;
          rounding_step?: number;
          secondary_color?: string | null;
          short_name?: string | null;
          slug?: string;
        };
        Relationships: [
          {
            foreignKeyName: "teams_default_kit_fk";
            columns: ["default_kit_id"];
            isOneToOne: false;
            referencedRelation: "kits";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      current_email: { Args: Record<PropertyKey, never>; Returns: string };
      is_platform_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_team_admin: { Args: { p_team: string }; Returns: boolean };
      is_team_owner: { Args: { p_team: string }; Returns: boolean };
      my_team_role: { Args: { p_team: string }; Returns: string };
      player_profile_stats: {
        Args: { p_from?: string; p_player: string; p_season?: string; p_to?: string };
        Returns: Json;
      };
      save_match_sheet: { Args: { p: Json }; Returns: string };
      set_default_bank_account: { Args: { p_account: string }; Returns: undefined };
      set_payment: {
        Args: { p_note?: string; p_paid: boolean; p_participant: string };
        Returns: undefined;
      };
      team_billing: {
        Args: { p_team: string };
        Returns: {
          is_guest: boolean;
          jersey_number: number;
          matches_count: number;
          name: string;
          outstanding: number;
          player_id: string;
          total_due: number;
          total_paid: number;
        }[];
      };
      team_leaderboard: {
        Args: { p_from?: string; p_season?: string; p_team: string; p_to?: string };
        Returns: {
          attendance_pct: number;
          display_name: string;
          draws: number;
          full_name: string;
          goals: number;
          goals_per_match: number;
          hat_tricks: number;
          jersey_number: number;
          losses: number;
          matches_played: number;
          mvp_count: number;
          player_id: string;
          player_position: Database["public"]["Enums"]["player_pos"];
          player_status: Database["public"]["Enums"]["player_status"];
          wins: number;
        }[];
      };
    };
    Enums: {
      admin_role: "owner" | "admin";
      foot: "right" | "left" | "both";
      kit_kind: "home" | "away" | "training" | "tournament" | "other";
      kit_pattern: "plain" | "stripes" | "hoops" | "halves" | "sash";
      match_status: "draft" | "final";
      match_type: "friendly" | "internal" | "tournament";
      player_pos: "GK" | "DF" | "MF" | "FW";
      player_status: "active" | "paused" | "left";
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
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      admin_role: ["owner", "admin"],
      foot: ["right", "left", "both"],
      kit_kind: ["home", "away", "training", "tournament", "other"],
      kit_pattern: ["plain", "stripes", "hoops", "halves", "sash"],
      match_status: ["draft", "final"],
      match_type: ["friendly", "internal", "tournament"],
      player_pos: ["GK", "DF", "MF", "FW"],
      player_status: ["active", "paused", "left"],
    },
  },
} as const;
