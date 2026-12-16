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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      ai_coauthor_actions: {
        Row: {
          branch_id: string | null
          created_at: string
          kind: string
          persona: string
          round_key: string
          story_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id?: string | null
          created_at?: string
          kind: string
          persona: string
          round_key: string
          story_id: string
        }
        Update: {
          branch_id?: string | null
          created_at?: string
          kind?: string
          persona?: string
          round_key?: string
          story_id?: string
        }
        Relationships: []
      }
      ai_coauthor_rounds: {
        Row: {
          first_seen_at: string
          round_key: string
          story_id: string
        }
        ComputedFields: never
        Insert: {
          first_seen_at?: string
          round_key: string
          story_id: string
        }
        Update: {
          first_seen_at?: string
          round_key?: string
          story_id?: string
        }
        Relationships: []
      }
      ai_coauthor_state: {
        Row: {
          id: string
          lease_until: string | null
          paused_at: string | null
          paused_reason: string | null
        }
        ComputedFields: never
        Insert: {
          id: string
          lease_until?: string | null
          paused_at?: string | null
          paused_reason?: string | null
        }
        Update: {
          id?: string
          lease_until?: string | null
          paused_at?: string | null
          paused_reason?: string | null
        }
        Relationships: []
      }
      ai_residents: {
        Row: {
          persona: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          persona: string
          user_id: string
        }
        Update: {
          persona?: string
          user_id?: string
        }
        Relationships: []
      }
      author_follows: {
        Row: {
          author_id: string
          created_at: string
          follower_id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          created_at?: string
          follower_id: string
        }
        Update: {
          author_id?: string
          created_at?: string
          follower_id?: string
        }
        Relationships: []
      }
      branch_notes: {
        Row: {
          author_id: string
          branch_id: string
          created_at: string
          id: string
          parent_note_id: string | null
          text: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          branch_id: string
          created_at?: string
          id?: string
          parent_note_id?: string | null
          text: string
        }
        Update: {
          author_id?: string
          branch_id?: string
          created_at?: string
          id?: string
          parent_note_id?: string | null
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "branch_notes_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "branch_notes_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "branch_notes_parent_note_id_fkey"
            columns: ["parent_note_id"]
            isOneToOne: false
            referencedRelation: "branch_notes"
            referencedColumns: ["id"]
          },
        ]
      }
      branch_reactions: {
        Row: {
          branch_id: string
          created_at: string
          id: string
          kind: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          id?: string
          kind: string
          user_id: string
        }
        Update: {
          branch_id?: string
          created_at?: string
          id?: string
          kind?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "branch_reactions_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "branch_reactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      branches: {
        Row: {
          author_id: string
          beat: string | null
          created_at: string
          id: string
          is_canon: boolean
          is_proposal: boolean
          ord: number
          parent_branch_id: string | null
          season_id: string | null
          story_id: string
          text: string
          trending: boolean
          vote_pct: number
          weight: Database["public"]["Enums"]["branch_weight"]
        }
        ComputedFields: never
        Insert: {
          author_id: string
          beat?: string | null
          created_at?: string
          id: string
          is_canon?: boolean
          is_proposal?: boolean
          ord?: number
          parent_branch_id?: string | null
          season_id?: string | null
          story_id: string
          text: string
          trending?: boolean
          vote_pct?: number
          weight?: Database["public"]["Enums"]["branch_weight"]
        }
        Update: {
          author_id?: string
          beat?: string | null
          created_at?: string
          id?: string
          is_canon?: boolean
          is_proposal?: boolean
          ord?: number
          parent_branch_id?: string | null
          season_id?: string | null
          story_id?: string
          text?: string
          trending?: boolean
          vote_pct?: number
          weight?: Database["public"]["Enums"]["branch_weight"]
        }
        Relationships: [
          {
            foreignKeyName: "branches_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "branches_parent_branch_id_fkey"
            columns: ["parent_branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "branches_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "branches_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      cast_decks: {
        Row: {
          created_at: string
          id: string
          owner_id: string
          story_id: string
          style: string
          title: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          owner_id: string
          story_id: string
          style: string
          title?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          owner_id?: string
          story_id?: string
          style?: string
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cast_decks_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cast_decks_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      character_cards: {
        Row: {
          anchor: string
          character_name: string
          cost: number
          created_at: string
          deck_id: string | null
          id: string
          media_path: string | null
          producer_id: string
          status: string
          story_id: string
          style: string
        }
        ComputedFields: never
        Insert: {
          anchor: string
          character_name: string
          cost?: number
          created_at?: string
          deck_id?: string | null
          id?: string
          media_path?: string | null
          producer_id: string
          status?: string
          story_id: string
          style: string
        }
        Update: {
          anchor?: string
          character_name?: string
          cost?: number
          created_at?: string
          deck_id?: string | null
          id?: string
          media_path?: string | null
          producer_id?: string
          status?: string
          story_id?: string
          style?: string
        }
        Relationships: [
          {
            foreignKeyName: "character_cards_deck_id_fkey"
            columns: ["deck_id"]
            isOneToOne: false
            referencedRelation: "cast_decks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "character_cards_producer_id_fkey"
            columns: ["producer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "character_cards_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      close_votes: {
        Row: {
          created_at: string
          id: string
          round_key: string
          story_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          round_key: string
          story_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          round_key?: string
          story_id?: string
          user_id?: string
        }
        Relationships: []
      }
      content_reports: {
        Row: {
          created_at: string
          id: string
          note: string | null
          reason: string
          reporter_id: string
          resolved_at: string | null
          resolved_by: string | null
          snapshot: string | null
          status: string
          story_id: string
          target_id: string
          target_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          note?: string | null
          reason: string
          reporter_id: string
          resolved_at?: string | null
          resolved_by?: string | null
          snapshot?: string | null
          status?: string
          story_id: string
          target_id: string
          target_type: string
        }
        Update: {
          created_at?: string
          id?: string
          note?: string | null
          reason?: string
          reporter_id?: string
          resolved_at?: string | null
          resolved_by?: string | null
          snapshot?: string | null
          status?: string
          story_id?: string
          target_id?: string
          target_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_reports_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      drop_visual_unlocks: {
        Row: {
          author_id: string | null
          author_share: number
          cast_owner_id: string | null
          cast_share: number
          cost: number
          created_at: string
          producer_share: number
          user_id: string
          visual_id: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          author_share?: number
          cast_owner_id?: string | null
          cast_share?: number
          cost: number
          created_at?: string
          producer_share: number
          user_id: string
          visual_id: string
        }
        Update: {
          author_id?: string | null
          author_share?: number
          cast_owner_id?: string | null
          cast_share?: number
          cost?: number
          created_at?: string
          producer_share?: number
          user_id?: string
          visual_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "drop_visual_unlocks_visual_id_fkey"
            columns: ["visual_id"]
            isOneToOne: false
            referencedRelation: "drop_visuals"
            referencedColumns: ["id"]
          },
        ]
      }
      drop_visual_votes: {
        Row: {
          created_at: string
          user_id: string
          visual_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
          visual_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
          visual_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "drop_visual_votes_visual_id_fkey"
            columns: ["visual_id"]
            isOneToOne: false
            referencedRelation: "drop_visuals"
            referencedColumns: ["id"]
          },
        ]
      }
      drop_visuals: {
        Row: {
          branch_id: string
          cost: number
          created_at: string
          deck_id: string | null
          framing: string
          hidden_at: string | null
          id: string
          is_founding: boolean
          job_id: string | null
          kind: string
          media_url: string | null
          mood: string
          panel_urls: string[]
          producer_id: string
          status: string
          story_id: string
          style: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          cost?: number
          created_at?: string
          deck_id?: string | null
          framing: string
          hidden_at?: string | null
          id?: string
          is_founding?: boolean
          job_id?: string | null
          kind: string
          media_url?: string | null
          mood: string
          panel_urls?: string[]
          producer_id: string
          status?: string
          story_id: string
          style: string
        }
        Update: {
          branch_id?: string
          cost?: number
          created_at?: string
          deck_id?: string | null
          framing?: string
          hidden_at?: string | null
          id?: string
          is_founding?: boolean
          job_id?: string | null
          kind?: string
          media_url?: string | null
          mood?: string
          panel_urls?: string[]
          producer_id?: string
          status?: string
          story_id?: string
          style?: string
        }
        Relationships: [
          {
            foreignKeyName: "drop_visuals_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "drop_visuals_deck_id_fkey"
            columns: ["deck_id"]
            isOneToOne: false
            referencedRelation: "cast_decks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "drop_visuals_producer_id_fkey"
            columns: ["producer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "drop_visuals_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      follows: {
        Row: {
          created_at: string
          follower_id: string
          story_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          follower_id: string
          story_id: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          story_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "follows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follows_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      lounge_drop_reactions: {
        Row: {
          branch_id: string
          created_at: string
          kind: string
          story_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          kind: string
          story_id: string
          user_id: string
        }
        Update: {
          branch_id?: string
          created_at?: string
          kind?: string
          story_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lounge_drop_reactions_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lounge_drop_reactions_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lounge_drop_reactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lounge_messages: {
        Row: {
          author_id: string
          branch_id: string | null
          created_at: string
          emotion: string | null
          hidden_at: string | null
          id: string
          story_id: string
          text: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          branch_id?: string | null
          created_at?: string
          emotion?: string | null
          hidden_at?: string | null
          id?: string
          story_id: string
          text: string
        }
        Update: {
          author_id?: string
          branch_id?: string | null
          created_at?: string
          emotion?: string | null
          hidden_at?: string | null
          id?: string
          story_id?: string
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "lounge_messages_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lounge_messages_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lounge_messages_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          created_at: string
          prefs: NonNullable<Json>
          push_enabled: boolean
          quiet_hours_end: string | null
          quiet_hours_start: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          prefs?: NonNullable<Json>
          push_enabled?: boolean
          quiet_hours_end?: string | null
          quiet_hours_start?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          prefs?: NonNullable<Json>
          push_enabled?: boolean
          quiet_hours_end?: string | null
          quiet_hours_start?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          kind: Database["public"]["Enums"]["notification_kind"]
          payload: NonNullable<Json>
          read_at: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          kind: Database["public"]["Enums"]["notification_kind"]
          payload?: NonNullable<Json>
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["notification_kind"]
          payload?: NonNullable<Json>
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_treasury_ledger: {
        Row: {
          amount: number
          created_at: string
          id: string
          payer_id: string | null
          source: string
          source_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          payer_id?: string | null
          source: string
          source_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          payer_id?: string | null
          source?: string
          source_id?: string | null
        }
        Relationships: []
      }
      pro_entitlements: {
        Row: {
          active_until: string
          provider: string
          revoked_at: string | null
          subscription_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active_until: string
          provider: string
          revoked_at?: string | null
          subscription_id: string
          user_id: string
        }
        Update: {
          active_until?: string
          provider?: string
          revoked_at?: string | null
          subscription_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pro_entitlements_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          handle: string | null
          hue: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          handle?: string | null
          hue?: string
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          handle?: string | null
          hue?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      reader_bookmarks: {
        Row: {
          branch_id: string
          story_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          story_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          branch_id?: string
          story_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reader_highlights: {
        Row: {
          branch_id: string
          created_at: string
          end_offset: number
          id: string
          note: string | null
          selected_text: string
          start_offset: number
          story_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          end_offset: number
          id?: string
          note?: string | null
          selected_text: string
          start_offset: number
          story_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          branch_id?: string
          created_at?: string
          end_offset?: number
          id?: string
          note?: string | null
          selected_text?: string
          start_offset?: number
          story_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      seasons: {
        Row: {
          created_at: string
          id: string
          number: string
          ord: number
          status: Database["public"]["Enums"]["season_status"]
          story_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          number: string
          ord?: number
          status?: Database["public"]["Enums"]["season_status"]
          story_id: string
          title: string
        }
        Update: {
          created_at?: string
          id?: string
          number?: string
          ord?: number
          status?: Database["public"]["Enums"]["season_status"]
          story_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "seasons_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      stakes: {
        Row: {
          amount: number
          branch_id: string
          created_at: string
          id: string
          payout: number | null
          round_key: string | null
          settled_at: string | null
          status: Database["public"]["Enums"]["stake_status"]
          story_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          branch_id: string
          created_at?: string
          id?: string
          payout?: number | null
          round_key?: string | null
          settled_at?: string | null
          status?: Database["public"]["Enums"]["stake_status"]
          story_id: string
          user_id: string
        }
        Update: {
          amount?: number
          branch_id?: string
          created_at?: string
          id?: string
          payout?: number | null
          round_key?: string | null
          settled_at?: string | null
          status?: Database["public"]["Enums"]["stake_status"]
          story_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stakes_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stakes_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stakes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      star_purchases: {
        Row: {
          amount_cents: number
          checkout_session_id: string
          created_at: string
          id: string
          package_id: string
          provider: string
          stars: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          checkout_session_id: string
          created_at?: string
          id?: string
          package_id: string
          provider?: string
          stars: number
          user_id: string
        }
        Update: {
          amount_cents?: number
          checkout_session_id?: string
          created_at?: string
          id?: string
          package_id?: string
          provider?: string
          stars?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "star_purchases_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      stories: {
        Row: {
          archived_at: string | null
          author_id: string
          cadence_hours: number
          closes_at: string | null
          contributors_count: number
          cover_style: string | null
          cover_url: string | null
          created_at: string
          gradient: string
          id: string
          readers_count: number
          seasons_count: number
          stakes_display: string
          status: Database["public"]["Enums"]["story_status"]
          story_cast: NonNullable<Json>
          synopsis: string | null
          tagline: string
          tags: string[]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          author_id: string
          cadence_hours?: number
          closes_at?: string | null
          contributors_count?: number
          cover_style?: string | null
          cover_url?: string | null
          created_at?: string
          gradient?: string
          id: string
          readers_count?: number
          seasons_count?: number
          stakes_display?: string
          status?: Database["public"]["Enums"]["story_status"]
          story_cast?: NonNullable<Json>
          synopsis?: string | null
          tagline: string
          tags?: string[]
          title: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          author_id?: string
          cadence_hours?: number
          closes_at?: string | null
          contributors_count?: number
          cover_style?: string | null
          cover_url?: string | null
          created_at?: string
          gradient?: string
          id?: string
          readers_count?: number
          seasons_count?: number
          stakes_display?: string
          status?: Database["public"]["Enums"]["story_status"]
          story_cast?: NonNullable<Json>
          synopsis?: string | null
          tagline?: string
          tags?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "stories_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      story_collaborators: {
        Row: {
          created_at: string
          id: string
          invited_by: string | null
          role: Database["public"]["Enums"]["story_collaborator_role"]
          story_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          invited_by?: string | null
          role?: Database["public"]["Enums"]["story_collaborator_role"]
          story_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          invited_by?: string | null
          role?: Database["public"]["Enums"]["story_collaborator_role"]
          story_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "story_collaborators_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      story_invitations: {
        Row: {
          accepted_at: string | null
          created_at: string
          expires_at: string
          id: string
          invited_by: string
          invitee_email: string | null
          invitee_handle: string | null
          invitee_user_id: string | null
          role: Database["public"]["Enums"]["story_collaborator_role"]
          status: Database["public"]["Enums"]["invitation_status"]
          story_id: string
          token: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          invited_by: string
          invitee_email?: string | null
          invitee_handle?: string | null
          invitee_user_id?: string | null
          role?: Database["public"]["Enums"]["story_collaborator_role"]
          status?: Database["public"]["Enums"]["invitation_status"]
          story_id: string
          token: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          invited_by?: string
          invitee_email?: string | null
          invitee_handle?: string | null
          invitee_user_id?: string | null
          role?: Database["public"]["Enums"]["story_collaborator_role"]
          status?: Database["public"]["Enums"]["invitation_status"]
          story_id?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "story_invitations_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      story_reads: {
        Row: {
          branch_id: string
          first_read_at: string
          reader_id: string
          story_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          first_read_at?: string
          reader_id: string
          story_id: string
        }
        Update: {
          branch_id?: string
          first_read_at?: string
          reader_id?: string
          story_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "story_reads_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "story_reads_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      story_votes: {
        Row: {
          branch_id: string
          created_at: string
          round_key: string
          story_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          round_key: string
          story_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          branch_id?: string
          created_at?: string
          round_key?: string
          story_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "story_votes_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "story_votes_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      user_devices: {
        Row: {
          created_at: string
          device_id: string
          enabled: boolean
          expo_push_token: string | null
          id: string
          last_seen_at: string
          platform: string
          updated_at: string
          user_id: string
          web_push_subscription: Json | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_id: string
          enabled?: boolean
          expo_push_token?: string | null
          id?: string
          last_seen_at?: string
          platform: string
          updated_at?: string
          user_id: string
          web_push_subscription?: Json | null
        }
        Update: {
          created_at?: string
          device_id?: string
          enabled?: boolean
          expo_push_token?: string | null
          id?: string
          last_seen_at?: string
          platform?: string
          updated_at?: string
          user_id?: string
          web_push_subscription?: Json | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      visual_ad_passes: {
        Row: {
          granted_at: string
          provider: string
          provider_event_id: string
          user_id: string
          visual_id: string
        }
        ComputedFields: never
        Insert: {
          granted_at?: string
          provider: string
          provider_event_id: string
          user_id: string
          visual_id: string
        }
        Update: {
          granted_at?: string
          provider?: string
          provider_event_id?: string
          user_id?: string
          visual_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "visual_ad_passes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visual_ad_passes_visual_id_fkey"
            columns: ["visual_id"]
            isOneToOne: false
            referencedRelation: "drop_visuals"
            referencedColumns: ["id"]
          },
        ]
      }
      wallet_balances: {
        Row: {
          available: number
          pending: number
          total_lost: number
          total_won: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          available?: number
          pending?: number
          total_lost?: number
          total_won?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          available?: number
          pending?: number
          total_lost?: number
          total_won?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallet_balances_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      wallet_rewards: {
        Row: {
          amount: number
          created_at: string
          id: string
          reason: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          reason: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          reason?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      acquire_ai_coauthor_lease: {
        Args: { p_seconds: number }
        Returns: boolean
      }
      ai_resident_vote: {
        Args: { p_branch_id: string; p_story_id: string; p_user_id: string }
        Returns: boolean
      }
      cast_story_vote: {
        Args: { p_branch_id: string; p_story_id: string }
        Returns: string
      }
      credit_star_purchase: {
        Args: {
          _amount_cents: number
          _package_id: string
          _session_id: string
          _stars: number
          _user_id: string
        }
        Returns: boolean
      }
      favorite_story: { Args: { _story_id: string }; Returns: number }
      file_content_report: {
        Args: {
          _note: string
          _reason: string
          _reporter: string
          _target_id: string
          _target_type: string
        }
        Returns: Json
      }
      finish_character_card: {
        Args: { _card_id: string; _media_path: string; _user_id: string }
        Returns: undefined
      }
      grant_verified_visual_ad_pass: {
        Args: {
          _event_id: string
          _provider: string
          _user_id: string
          _visual_id: string
        }
        Returns: Json
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      lounge_reaction_counts: {
        Args: { p_story_id: string }
        Returns: {
          branch_id: string
          kind: string
          mine: boolean
          total: number
        }[]
      }
      proposal_vote_tallies: {
        Args: { p_story_id: string }
        Returns: {
          branch_id: string
          staker_count: number
          total_stake: number
          voter_count: number
        }[]
      }
      record_story_read: {
        Args: { _branch_id: string; _story_id: string }
        Returns: number
      }
      redesign_character_card: {
        Args: {
          _card_id: string
          _expected_media_path: string
          _media_path: string
          _user_id: string
        }
        Returns: string
      }
      refund_visual_coins: {
        Args: { _cost: number; _user_id: string }
        Returns: undefined
      }
      resolve_content_report: {
        Args: {
          _action: string
          _moderator: string
          _target_id: string
          _target_type: string
        }
        Returns: number
      }
      settle_story_vote_round: {
        Args: { p_early?: boolean; p_story_id: string }
        Returns: Json
      }
      spend_cover_redesign: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      spend_visual_coins: {
        Args: { _cost: number; _user_id: string }
        Returns: number
      }
      unlock_visual: {
        Args: {
          _cost: number
          _producer_share: number
          _user_id: string
          _visual_id: string
        }
        Returns: number
      }
      visual_access_context: { Args: { _user_id: string }; Returns: Json }
      withdraw_story_vote: {
        Args: { p_branch_id: string; p_story_id: string }
        Returns: string
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
      branch_weight: "high" | "mid" | "low"
      invitation_status:
        | "pending"
        | "accepted"
        | "declined"
        | "revoked"
        | "expired"
      notification_kind:
        | "round_settled"
        | "branch_canon"
        | "stake_won"
        | "stake_lost"
        | "reply"
        | "reaction"
        | "follow"
        | "system"
        | "collab_invite"
        | "collab_accepted"
        | "invite_pending"
        | "season_opened"
        | "vote_opened"
        | "vote_resolved"
        | "publish_live"
        | "mention"
      season_status: "upcoming" | "live" | "ended"
      stake_status: "pending" | "won" | "lost" | "refunded"
      story_collaborator_role: "co_author" | "editor" | "viewer"
      story_status: "upcoming" | "new" | "live" | "ending-soon" | "ended"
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
      app_role: ["admin", "moderator", "user"],
      branch_weight: ["high", "mid", "low"],
      invitation_status: [
        "pending",
        "accepted",
        "declined",
        "revoked",
        "expired",
      ],
      notification_kind: [
        "round_settled",
        "branch_canon",
        "stake_won",
        "stake_lost",
        "reply",
        "reaction",
        "follow",
        "system",
        "collab_invite",
        "collab_accepted",
        "invite_pending",
        "season_opened",
        "vote_opened",
        "vote_resolved",
        "publish_live",
        "mention",
      ],
      season_status: ["upcoming", "live", "ended"],
      stake_status: ["pending", "won", "lost", "refunded"],
      story_collaborator_role: ["co_author", "editor", "viewer"],
      story_status: ["upcoming", "new", "live", "ending-soon", "ended"],
    },
  },
} as const
