// Stand-in for ../supabase in demo builds: no client, no configuration, no network.
const user = { email: "Visiteur démo" };

export const supabase = {
  auth: {
    getUser: async () => ({ data: { user }, error: null }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
    signOut: async () => ({ error: null }),
    signInWithPassword: async () => ({ data: { user }, error: null }),
  },
};
