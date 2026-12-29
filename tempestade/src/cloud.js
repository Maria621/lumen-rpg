import { createClient } from "@supabase/supabase-js";
import { supabaseUrl, publishableKey } from "./config.js";
import { validate } from "./game.js";

export const client =
  supabaseUrl && publishableKey
    ? createClient(supabaseUrl, publishableKey, {
        auth: {
          persistSession: false,
          detectSessionInUrl: false,
          autoRefreshToken: true,
        },
        global: {
          fetch: (input, init) =>
            fetch(input, { ...init, signal: AbortSignal.timeout(15000) }),
        },
      })
    : null;

// Each session owns its queue. Never send a pending write as a different player.
export class CloudSlot {
  constructor(db, user) {
    this.db = db;
    this.user = user;
    this.revision = 0;
    this.tail = Promise.resolve();
  }
  async load() {
    const { data, error } = await this.db
      .from("lumen_saves")
      .select("state,revision")
      .eq("user_id", this.user.id)
      .maybeSingle();
    if (error) throw error;
    this.revision = data?.revision ?? 0;
    return data ? validate(data.state) : null;
  }
  save(state) {
    const snapshot = structuredClone(validate(state));
    const write = async () => {
      const table = this.db.from("lumen_saves");
      const query =
        this.revision === 0
          ? table.insert({ user_id: this.user.id, state: snapshot })
          : table
              .update({ state: snapshot })
              .eq("user_id", this.user.id)
              .eq("revision", this.revision);
      const { data, error } = await query.select("revision").maybeSingle();
      if (error && error.code !== "23505") throw error;
      if (!data) throw Error("conflict");
      this.revision = data.revision;
    };
    this.tail = this.tail.catch(() => {}).then(write);
    return this.tail;
  }
}
