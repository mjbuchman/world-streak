
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "attempts": {
                  Row: {
                    "challenge_type": string,"counted_weight": number,"game_date": string,"id": string,"inputs": Json | null,"ip_hash": string | null,"over_limit": boolean,"passed": boolean | null,"position": number,"score": number | null,"seed": number,"started_at": string,"submitted_at": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "challenge_type": string,"counted_weight": number,"game_date": string,"id"?: string,"inputs"?: Json | null,"ip_hash"?: string | null,"over_limit"?: boolean,"passed"?: boolean | null,"position"?: number,"score"?: number | null,"seed": number,"started_at"?: string,"submitted_at"?: string | null,"user_id": string
                  }
                  Update: {
                    "challenge_type"?: string,"counted_weight"?: number,"game_date"?: string,"id"?: string,"inputs"?: Json | null,"ip_hash"?: string | null,"over_limit"?: boolean,"passed"?: boolean | null,"position"?: number,"score"?: number | null,"seed"?: number,"started_at"?: string,"submitted_at"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "attempts_challenge_type_fkey"
      columns: ["challenge_type"]
isOneToOne: false
      referencedRelation: "challenge_types"
      referencedColumns: ["type"]
    },{
      foreignKeyName: "attempts_game_date_fkey"
      columns: ["game_date"]
isOneToOne: false
      referencedRelation: "game_days"
      referencedColumns: ["game_date"]
    },{
      foreignKeyName: "attempts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    }
                  ]
                },"challenge_types": {
                  Row: {
                    "direction": string,"scores_since": string | null,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "direction": string,"scores_since"?: string | null,"type": string
                  }
                  Update: {
                    "direction"?: string,"scores_since"?: string | null,"type"?: string
                  }
                  Relationships: [
                    
                  ]
                },"cheat_flags": {
                  Row: {
                    "attempt_id": string,"created_at": string,"id": number,"reason": string,"status": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempt_id": string,"created_at"?: string,"id"?: never,"reason": string,"status"?: string,"user_id": string
                  }
                  Update: {
                    "attempt_id"?: string,"created_at"?: string,"id"?: never,"reason"?: string,"status"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "cheat_flags_attempt_id_fkey"
      columns: ["attempt_id"]
isOneToOne: false
      referencedRelation: "attempts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "cheat_flags_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    }
                  ]
                },"cycles": {
                  Row: {
                    "base_prize_cents": number,"charity_name": string | null,"charity_note": string | null,"donated_on": string | null,"donation_cents": number | null,"draw_ticket_count": number | null,"draw_ticket_index": number | null,"drawn_at": string | null,"end_date": string,"goal_reached_on": string | null,"number": number,"paid_on": string | null,"receipt_url": string | null,"rollover_in_cents": number,"start_date": string,"winner_user_id": string | null,"cycle_drawable": boolean | null
                  }
                  ComputedFields: "cycle_drawable"
                  Insert: {
                    "base_prize_cents"?: number,"charity_name"?: string | null,"charity_note"?: string | null,"donated_on"?: string | null,"donation_cents"?: number | null,"draw_ticket_count"?: number | null,"draw_ticket_index"?: number | null,"drawn_at"?: string | null,"end_date": string,"goal_reached_on"?: string | null,"number": number,"paid_on"?: string | null,"receipt_url"?: string | null,"rollover_in_cents"?: number,"start_date": string,"winner_user_id"?: string | null
                  }
                  Update: {
                    "base_prize_cents"?: number,"charity_name"?: string | null,"charity_note"?: string | null,"donated_on"?: string | null,"donation_cents"?: number | null,"draw_ticket_count"?: number | null,"draw_ticket_index"?: number | null,"drawn_at"?: string | null,"end_date"?: string,"goal_reached_on"?: string | null,"number"?: number,"paid_on"?: string | null,"receipt_url"?: string | null,"rollover_in_cents"?: number,"start_date"?: string,"winner_user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "cycles_winner_user_id_fkey"
      columns: ["winner_user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"day_results": {
                  Row: {
                    "counted": boolean,"counted_weight": number,"decided_at": string | null,"game_date": string,"losses": number,"outcome": string | null,"user_id": string,"wins": number
                  }
                  ComputedFields: never
                  Insert: {
                    "counted"?: boolean,"counted_weight": number,"decided_at"?: string | null,"game_date": string,"losses"?: number,"outcome"?: string | null,"user_id": string,"wins"?: number
                  }
                  Update: {
                    "counted"?: boolean,"counted_weight"?: number,"decided_at"?: string | null,"game_date"?: string,"losses"?: number,"outcome"?: string | null,"user_id"?: string,"wins"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "day_results_game_date_fkey"
      columns: ["game_date"]
isOneToOne: false
      referencedRelation: "game_days"
      referencedColumns: ["game_date"]
    },{
      foreignKeyName: "day_results_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    }
                  ]
                },"entries": {
                  Row: {
                    "attempt_id": string,"created_at": string,"cycle_number": number,"game_date": string,"id": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempt_id": string,"created_at"?: string,"cycle_number": number,"game_date": string,"id"?: never,"user_id": string
                  }
                  Update: {
                    "attempt_id"?: string,"created_at"?: string,"cycle_number"?: number,"game_date"?: string,"id"?: never,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "entries_attempt_id_fkey"
      columns: ["attempt_id"]
isOneToOne: true
      referencedRelation: "attempts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "entries_cycle_number_fkey"
      columns: ["cycle_number"]
isOneToOne: false
      referencedRelation: "cycles"
      referencedColumns: ["number"]
    },{
      foreignKeyName: "entries_cycle_number_fkey"
      columns: ["cycle_number"]
isOneToOne: false
      referencedRelation: "cycles_public"
      referencedColumns: ["number"]
    },{
      foreignKeyName: "entries_game_date_fkey"
      columns: ["game_date"]
isOneToOne: false
      referencedRelation: "game_days"
      referencedColumns: ["game_date"]
    },{
      foreignKeyName: "entries_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    }
                  ]
                },"game_day_counters": {
                  Row: {
                    "attempts": number,"completed_days": number,"game_date": string,"passed_days": number,"passes": number,"updated_at": string,"weighted_attempts": number,"weighted_completed_days": number,"weighted_passed_days": number,"weighted_passes": number
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"completed_days"?: number,"game_date": string,"passed_days"?: number,"passes"?: number,"updated_at"?: string,"weighted_attempts"?: number,"weighted_completed_days"?: number,"weighted_passed_days"?: number,"weighted_passes"?: number
                  }
                  Update: {
                    "attempts"?: number,"completed_days"?: number,"game_date"?: string,"passed_days"?: number,"passes"?: number,"updated_at"?: string,"weighted_attempts"?: number,"weighted_completed_days"?: number,"weighted_passed_days"?: number,"weighted_passes"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "game_day_counters_game_date_fkey"
      columns: ["game_date"]
isOneToOne: true
      referencedRelation: "game_days"
      referencedColumns: ["game_date"]
    }
                  ]
                },"game_day_games": {
                  Row: {
                    "challenge_type": string,"game_date": string,"pass_target": number,"position": number
                  }
                  ComputedFields: never
                  Insert: {
                    "challenge_type": string,"game_date": string,"pass_target": number,"position": number
                  }
                  Update: {
                    "challenge_type"?: string,"game_date"?: string,"pass_target"?: number,"position"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "game_day_games_challenge_type_fkey"
      columns: ["challenge_type"]
isOneToOne: false
      referencedRelation: "challenge_types"
      referencedColumns: ["type"]
    },{
      foreignKeyName: "game_day_games_game_date_fkey"
      columns: ["game_date"]
isOneToOne: false
      referencedRelation: "game_days"
      referencedColumns: ["game_date"]
    }
                  ]
                },"game_days": {
                  Row: {
                    "closed_at": string | null,"edited": boolean,"final_pass_rate": number | null,"game_date": string,"outcome": string | null,"survival_threshold": number
                  }
                  ComputedFields: never
                  Insert: {
                    "closed_at"?: string | null,"edited"?: boolean,"final_pass_rate"?: number | null,"game_date": string,"outcome"?: string | null,"survival_threshold": number
                  }
                  Update: {
                    "closed_at"?: string | null,"edited"?: boolean,"final_pass_rate"?: number | null,"game_date"?: string,"outcome"?: string | null,"survival_threshold"?: number
                  }
                  Relationships: [
                    
                  ]
                },"game_settings": {
                  Row: {
                    "default_pass_targets": NonNullable<Json>,"default_survival_threshold": number,"full_weight_after_days": number,"id": boolean,"ip_daily_start_limit": number,"new_account_weight": number,"pass_target_percentile": number,"pass_target_streak_step": number,"percentile_lookback_days": number,"percentile_min_sample": number,"pool": (string)[],"prize_enabled": boolean,"threshold_streak_step": number
                  }
                  ComputedFields: never
                  Insert: {
                    "default_pass_targets"?: NonNullable<Json>,"default_survival_threshold"?: number,"full_weight_after_days"?: number,"id"?: boolean,"ip_daily_start_limit"?: number,"new_account_weight"?: number,"pass_target_percentile"?: number,"pass_target_streak_step"?: number,"percentile_lookback_days"?: number,"percentile_min_sample"?: number,"pool"?: (string)[],"prize_enabled"?: boolean,"threshold_streak_step"?: number
                  }
                  Update: {
                    "default_pass_targets"?: NonNullable<Json>,"default_survival_threshold"?: number,"full_weight_after_days"?: number,"id"?: boolean,"ip_daily_start_limit"?: number,"new_account_weight"?: number,"pass_target_percentile"?: number,"pass_target_streak_step"?: number,"percentile_lookback_days"?: number,"percentile_min_sample"?: number,"pool"?: (string)[],"prize_enabled"?: boolean,"threshold_streak_step"?: number
                  }
                  Relationships: [
                    
                  ]
                },"players": {
                  Row: {
                    "created_at": string,"flagged": boolean,"id": string,"weight": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"flagged"?: boolean,"id"?: string,"weight"?: number
                  }
                  Update: {
                    "created_at"?: string,"flagged"?: boolean,"id"?: string,"weight"?: number
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "birth_date": string,"country": string,"created_at": string,"flagged": boolean,"id": string,"is_admin": boolean,"weight": number
                  }
                  ComputedFields: never
                  Insert: {
                    "birth_date": string,"country": string,"created_at"?: string,"flagged"?: boolean,"id": string,"is_admin"?: boolean,"weight"?: number
                  }
                  Update: {
                    "birth_date"?: string,"country"?: string,"created_at"?: string,"flagged"?: boolean,"id"?: string,"is_admin"?: boolean,"weight"?: number
                  }
                  Relationships: [
                    
                  ]
                },"rate_limits": {
                  Row: {
                    "count": number,"expires_at": string,"key": string,"window_start": string
                  }
                  ComputedFields: never
                  Insert: {
                    "count": number,"expires_at": string,"key": string,"window_start": string
                  }
                  Update: {
                    "count"?: number,"expires_at"?: string,"key"?: string,"window_start"?: string
                  }
                  Relationships: [
                    
                  ]
                },"streak_runs": {
                  Row: {
                    "end_date": string | null,"id": number,"length": number,"start_date": string
                  }
                  ComputedFields: never
                  Insert: {
                    "end_date"?: string | null,"id"?: never,"length": number,"start_date": string
                  }
                  Update: {
                    "end_date"?: string | null,"id"?: never,"length"?: number,"start_date"?: string
                  }
                  Relationships: [
                    
                  ]
                },"vault_deposits": {
                  Row: {
                    "amount_cents": number,"created_at": string,"cycle_number": number,"game_date": string,"streak_day": number
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents": number,"created_at"?: string,"cycle_number": number,"game_date": string,"streak_day": number
                  }
                  Update: {
                    "amount_cents"?: number,"created_at"?: string,"cycle_number"?: number,"game_date"?: string,"streak_day"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "vault_deposits_cycle_number_fkey"
      columns: ["cycle_number"]
isOneToOne: false
      referencedRelation: "cycles"
      referencedColumns: ["number"]
    },{
      foreignKeyName: "vault_deposits_cycle_number_fkey"
      columns: ["cycle_number"]
isOneToOne: false
      referencedRelation: "cycles_public"
      referencedColumns: ["number"]
    }
                  ]
                },"vault_ladder": {
                  Row: {
                    "amount_cents": number,"from_streak_day": number
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents": number,"from_streak_day": number
                  }
                  Update: {
                    "amount_cents"?: number,"from_streak_day"?: number
                  }
                  Relationships: [
                    
                  ]
                },"vault_ladder_changes": {
                  Row: {
                    "changed_at": string,"changed_by": string,"id": number,"steps": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "changed_at"?: string,"changed_by": string,"id"?: never,"steps": NonNullable<Json>
                  }
                  Update: {
                    "changed_at"?: string,"changed_by"?: string,"id"?: never,"steps"?: NonNullable<Json>
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "cycles_public": {
                  Row: {
                    "base_prize_cents": number,"charity_name": string | null,"charity_note": string | null,"donated_on": string | null,"donation_cents": number | null,"drawn_at": string | null,"end_date": string,"goal_reached_on": string | null,"number": number,"paid_on": string | null,"receipt_url": string | null,"rollover_in_cents": number,"start_date": string
                  }
                  ComputedFields: never
                  Insert: {
                           "base_prize_cents"?: number | null,"charity_name"?: string | null,"charity_note"?: string | null,"donated_on"?: string | null,"donation_cents"?: number | null,"drawn_at"?: string | null,"end_date"?: string | null,"goal_reached_on"?: string | null,"number"?: number | null,"paid_on"?: string | null,"receipt_url"?: string | null,"rollover_in_cents"?: number | null,"start_date"?: string | null
                         }
                        Update: {
                           "base_prize_cents"?: number | null,"charity_name"?: string | null,"charity_note"?: string | null,"donated_on"?: string | null,"donation_cents"?: number | null,"drawn_at"?: string | null,"end_date"?: string | null,"goal_reached_on"?: string | null,"number"?: number | null,"paid_on"?: string | null,"receipt_url"?: string | null,"rollover_in_cents"?: number | null,"start_date"?: string | null
                         }
                        Relationships: [
                    
                  ]
                },"drawable_entries": {
                  Row: {
                    "cycle_number": number,"game_date": string,"id": number,"user_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "entries_cycle_number_fkey"
      columns: ["cycle_number"]
isOneToOne: false
      referencedRelation: "cycles"
      referencedColumns: ["number"]
    },{
      foreignKeyName: "entries_cycle_number_fkey"
      columns: ["cycle_number"]
isOneToOne: false
      referencedRelation: "cycles_public"
      referencedColumns: ["number"]
    },{
      foreignKeyName: "entries_game_date_fkey"
      columns: ["game_date"]
isOneToOne: false
      referencedRelation: "game_days"
      referencedColumns: ["game_date"]
    },{
      foreignKeyName: "entries_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "admin_cycle_winners":
{ Args: Record<PropertyKey, never>; Returns: {
              "cycle_number": number,"email": string,"email_verified": boolean,"ticket_count": number,"ticket_index": number
            }[]
                           },
"admin_draw_winner":
{ Args: { "p_cycle": number }; Returns: string
                           },
"admin_mark_paid":
{ Args: { "p_cycle": number }; Returns: string
                           },
"admin_open_flags":
{ Args: Record<PropertyKey, never>; Returns: {
              "created_at": string,"email": string,"flag_id": number,"game_date": string,"reason": string,"score": number
            }[]
                           },
"admin_record_donation":
{ Args: { "p_cycle": number,"p_donated_on": string,"p_donation_cents": number,"p_receipt_url": string }; Returns: string
                           },
"admin_save_vault_ladder":
{ Args: { "p_steps": Json }; Returns: string
                           },
"admin_set_cycle_charity":
{ Args: { "p_charity_name": string,"p_cycle": number,"p_note": string }; Returns: string
                           },
"challenge_for":
{ Args: { "d": string }; Returns: string
                           },
"close_due_game_days":
{ Args: { "at"?: string }; Returns: number
                           },
"close_game_day":
{ Args: { "d": string }; Returns: string
                           },
"close_game_day_unchecked":
{ Args: { "d": string }; Returns: string
                           },
"crowd_percentile":
{ Args: { "p_challenge": string,"p_date": string,"p_user": string }; Returns: {
              "below": number,"equal": number,"sample": number
            }[]
                           },
"cycle_drawable":
{ Args: { "c": Omit<Database["public"]['Tables']["cycles"]['Row'], Database["public"]['Tables']["cycles"]['ComputedFields']> }; Returns: boolean
                           },
"cycle_for":
{ Args: { "d": string }; Returns: number
                           },
"daily_seed":
{ Args: { "d": string }; Returns: number
                           },
"deadline_utc_hour":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"ensure_game_day":
{ Args: { "d": string }; Returns: undefined
                           },
"game_date_at":
{ Args: { "ts": string }; Returns: string
                           },
"health_check":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"ip_start_allowed":
{ Args: { "p_day": string,"p_ip_hash": string,"p_player": string }; Returns: boolean
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"lineup_at":
{ Args: { "i": number,"pool": (string)[] }; Returns: (string)[]
                           },
"lineup_for":
{ Args: { "d": string,"previous": (string)[] }; Returns: (string)[]
                           },
"lineup_of":
{ Args: { "d": string }; Returns: (string)[]
                           },
"may_see_day":
{ Args: { "d": string }; Returns: boolean
                           },
"my_entry_count":
{ Args: { "cycle": number }; Returns: number
                           },
"pass_target_for":
{ Args: { "challenge": string,"d": string,"streak": number }; Returns: number
                           },
"pass_targets_are_valid":
{ Args: { "targets": Json }; Returns: boolean
                           },
"prepare_next_cycle":
{ Args: { "d": string }; Returns: undefined
                           },
"prize_enabled":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"rate_limit_hit":
{ Args: { "p_key": string,"p_max": number,"p_window_seconds": number }; Returns: boolean
                           },
"record_attempt_result":
{ Args: { "p_attempt_id": string,"p_inputs": Json,"p_passed": boolean,"p_score": number }; Returns: string
                           },
"record_attempt_result_unchecked":
{ Args: { "p_attempt_id": string,"p_inputs": Json,"p_passed": boolean,"p_score": number }; Returns: string
                           },
"record_cheat_flags":
{ Args: { "p_attempt_id": string,"p_reasons": (string)[] }; Returns: undefined
                           },
"recount_game_day":
{ Args: { "d": string }; Returns: undefined
                           },
"refresh_day_result":
{ Args: { "d": string,"p_attempt": string,"p_count": boolean,"p_user": string }; Returns: undefined
                           },
"refresh_flagged_day":
{ Args: { "p_attempt_id": string }; Returns: undefined
                           },
"review_cheat_flag":
{ Args: { "p_decision": string,"p_flag_id": number }; Returns: string
                           },
"save_game_day":
{ Args: { "d": string,"games": (string)[],"targets": (number)[],"threshold": number }; Returns: boolean
                           },
"started_games":
{ Args: { "first_day": string,"last_day": string }; Returns: {
              "game_date": string,"game_position": number
            }[]
                           },
"uniform_random_below":
{ Args: { "n": number }; Returns: number
                           },
"vault_ladder_amount":
{ Args: { "streak_day": number }; Returns: number
                           },
"world_streak":
{ Args: Record<PropertyKey, never>; Returns: {
              "best": number,"current": number,"current_start_date": string
            }[]
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
