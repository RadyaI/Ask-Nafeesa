## Table `profiles`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `full_name` | `text` |  Nullable |
| `avatar_url` | `text` |  Nullable |
| `role` | `user_role` |  |
| `buddy_id` | `text` |  Nullable |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |
| `points` | `int4` |  |

## Table `events`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `title` | `text` |  |
| `description` | `text` |  Nullable |
| `speaker` | `text` |  Nullable |
| `location` | `text` |  Nullable |
| `starts_at` | `timestamptz` |  |
| `ends_at` | `timestamptz` |  Nullable |
| `image_url` | `text` |  Nullable |
| `is_published` | `bool` |  |
| `created_by` | `uuid` |  Nullable |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `cycle_profiles`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `user_id` | `uuid` | Primary |
| `category` | `text` |  Nullable |
| `typical_haid_days` | `int2` |  Nullable |
| `typical_suci_days` | `int2` |  Nullable |
| `madzhab` | `text` |  Nullable |
| `settings` | `jsonb` |  |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `cycle_logs`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `start_date` | `date` |  |
| `end_date` | `date` |  Nullable |
| `inputs` | `jsonb` |  |
| `notes` | `text` |  Nullable |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `conversations`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `title` | `text` |  Nullable |
| `status` | `conversation_status` |  |
| `escalated_at` | `timestamptz` |  Nullable |
| `last_message_at` | `timestamptz` |  |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `messages`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `conversation_id` | `uuid` |  |
| `sender_type` | `message_sender` |  |
| `sender_id` | `uuid` |  Nullable |
| `content` | `text` |  |
| `created_at` | `timestamptz` |  |

## Table `push_tokens`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `token` | `text` |  Unique |
| `platform` | `text` |  Nullable |
| `created_at` | `timestamptz` |  |

## Table `prayer_logs`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `prayer_date` | `date` |  |
| `prayer_key` | `text` |  |
| `points` | `int4` |  |
| `checked_at` | `timestamptz` |  |

## Custom Types / Enums

### `user_role`

`user` | `admin`

### `conversation_status`

`ai` | `escalated` | `answered` | `closed`

### `message_sender`

`user` | `ai` | `admin`

## RLS Policies

### `events`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `events: admin delete` | DELETE | authenticated | PERMISSIVE | `is_admin()` | — |
| `events: admin update` | UPDATE | authenticated | PERMISSIVE | `is_admin()` | `is_admin()` |
| `events: admin insert` | INSERT | authenticated | PERMISSIVE | — | `is_admin()` |
| `events: read published or admin` | SELECT | authenticated | PERMISSIVE | `(is_published OR is_admin())` | — |

### `cycle_profiles`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `cycle_profiles: owner all` | ALL | authenticated | PERMISSIVE | `(user_id = auth.uid())` | `(user_id = auth.uid())` |

### `cycle_logs`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `cycle_logs: owner all` | ALL | authenticated | PERMISSIVE | `(user_id = auth.uid())` | `(user_id = auth.uid())` |

### `profiles`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `profiles: admin update all` | UPDATE | authenticated | PERMISSIVE | `is_admin()` | `is_admin()` |
| `profiles: update own (role locked)` | UPDATE | authenticated | PERMISSIVE | `(id = auth.uid())` | `((id = auth.uid()) AND (role = ( SELECT p.role    FROM profiles p   WHERE (p.id = auth.uid()))))` |
| `profiles: read own or admin` | SELECT | authenticated | PERMISSIVE | `((id = auth.uid()) OR is_admin())` | — |

### `conversations`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `conversations: admin update` | UPDATE | authenticated | PERMISSIVE | `is_admin()` | `is_admin()` |
| `conversations: user update own` | UPDATE | authenticated | PERMISSIVE | `(user_id = auth.uid())` | `(user_id = auth.uid())` |
| `conversations: user create own` | INSERT | authenticated | PERMISSIVE | — | `(user_id = auth.uid())` |
| `conversations: read own or admin` | SELECT | authenticated | PERMISSIVE | `((user_id = auth.uid()) OR is_admin())` | — |

### `messages`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `messages: admin insert` | INSERT | authenticated | PERMISSIVE | — | `(is_admin() AND (sender_type = 'admin'::message_sender) AND (sender_id = auth.uid()))` |
| `messages: user insert own` | INSERT | authenticated | PERMISSIVE | — | `((sender_type = 'user'::message_sender) AND (sender_id = auth.uid()) AND (EXISTS ( SELECT 1    FROM conversations c   WHERE ((c.id = messages.conversation_id) AND (c.user_id = auth.uid())))))` |
| `messages: read own conversation or admin` | SELECT | authenticated | PERMISSIVE | `(is_admin() OR (EXISTS ( SELECT 1    FROM conversations c   WHERE ((c.id = messages.conversation_id) AND (c.user_id = auth.uid())))))` | — |

### `push_tokens`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `push_tokens: owner all` | ALL | authenticated | PERMISSIVE | `(user_id = auth.uid())` | `(user_id = auth.uid())` |

### `prayer_logs`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Users can insert own prayer logs` | INSERT | public | PERMISSIVE | — | `(auth.uid() = user_id)` |
| `Users can view own prayer logs` | SELECT | public | PERMISSIVE | `(auth.uid() = user_id)` | — |

