import { supabase } from "@/lib/supabase";
import type { Prospector, Responsable } from "@/lib/types/prospection";

function cleanUsername(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9_.-]/g, "");
}

/**
 * Récupère tous les responsables avec leurs statistiques consolidées
 */
export async function getResponsables(): Promise<Responsable[]> {
  try {
    // 1. Tenter la fonction RPC get_responsables_stats si déployée
    try {
      const { data: rpcData, error: rpcErr } = await supabase.rpc("get_responsables_stats");
      if (!rpcErr && Array.isArray(rpcData) && rpcData.length > 0) {
        return rpcData.map((r: any) => ({
          id: r.responsable_id,
          full_name: r.responsable_name || "Responsable",
          username: r.responsable_username || `resp_${r.responsable_id.slice(0, 5)}`,
          phone: r.responsable_phone,
          wilaya: r.responsable_wilaya || null,
          commune: null,
          status: (r.responsable_status as "active" | "suspended") || "active",
          created_at: r.created_at,
          team_count: Number(r.team_count) || 0,
          assigned_prospects_count: Number(r.assigned_prospects) || 0,
          active_trials_count: Number(r.active_trials) || 0,
          conversions_count: Number(r.conversions_count) || 0,
        }));
      }
    } catch {
      // Ignorer et passer au fallback
    }

    // 2. Fallback manuel : lire les profils avec rôle 'responsable'
    const { data: profiles, error } = await supabase
      .from("profiles")
      .select("id, full_name, username, phone, wilaya, commune, status, created_at")
      .eq("role", "responsable")
      .order("created_at", { ascending: false });

    if (error) {
      console.warn("Erreur lecture responsables :", error.message);
      return [];
    }

    if (!profiles || profiles.length === 0) return [];

    // Calculer les métriques par responsable
    const results = await Promise.all(
      profiles.map(async (p) => {
        let teamCount = 0;
        let teamIds: string[] = [];
        let assignedCount = 0;
        let trialsCount = 0;
        let convCount = 0;

        try {
          const { count, data } = await supabase
            .from("profiles")
            .select("id", { count: "exact" })
            .eq("manager_id", p.id)
            .eq("role", "prospector");
          teamCount = count || 0;
          teamIds = (data || []).map((t) => t.id);
        } catch (_) {}

        try {
          if (teamIds.length > 0) {
            const [totalRes, trialsRes, convRes] = await Promise.all([
              supabase
                .from("prospects")
                .select("*", { count: "exact", head: true })
                .or(`manager_id.eq.${p.id},assigned_to.in.(${teamIds.join(",")})`),
              supabase
                .from("prospects")
                .select("*", { count: "exact", head: true })
                .or(`manager_id.eq.${p.id},assigned_to.in.(${teamIds.join(",")})`)
                .eq("status", "trial"),
              supabase
                .from("prospects")
                .select("*", { count: "exact", head: true })
                .or(`manager_id.eq.${p.id},assigned_to.in.(${teamIds.join(",")})`)
                .or("finale.eq.paid,status.eq.converted"),
            ]);
            assignedCount = totalRes.count || 0;
            trialsCount = trialsRes.count || 0;
            convCount = convRes.count || 0;
          } else {
            const [totalRes, trialsRes, convRes] = await Promise.all([
              supabase.from("prospects").select("*", { count: "exact", head: true }).eq("manager_id", p.id),
              supabase.from("prospects").select("*", { count: "exact", head: true }).eq("manager_id", p.id).eq("status", "trial"),
              supabase.from("prospects").select("*", { count: "exact", head: true }).eq("manager_id", p.id).or("finale.eq.paid,status.eq.converted"),
            ]);
            assignedCount = totalRes.count || 0;
            trialsCount = trialsRes.count || 0;
            convCount = convRes.count || 0;
          }
        } catch (_) {}

        return {
          id: p.id,
          full_name: p.full_name || "Responsable",
          username: p.username || cleanUsername(p.full_name || `resp_${p.id.slice(0, 5)}`),
          phone: p.phone,
          wilaya: p.wilaya || null,
          commune: p.commune || null,
          status: (p.status as "active" | "suspended") || "active",
          created_at: p.created_at,
          team_count: teamCount || 0,
          assigned_prospects_count: assignedCount,
          active_trials_count: trialsCount,
          conversions_count: convCount,
        };
      })
    );

    return results;
  } catch (err) {
    console.error("Erreur getResponsables :", err);
    return [];
  }
}

/**
 * Créer un nouveau compte Responsable (Admin uniquement)
 */
export async function createResponsable(payload: {
  full_name: string;
  username: string;
  password: string;
  phone: string;
  wilaya: string;
  commune?: string;
  notes?: string;
}): Promise<{ success: boolean; error?: string; user_id?: string }> {
  try {
    const username = cleanUsername(payload.username);
    if (!username || username.length < 3) {
      return { success: false, error: "Le nom d'utilisateur doit comporter au moins 3 caractères alphanumériques." };
    }
    if (!payload.password || payload.password.length < 6) {
      return { success: false, error: "Le mot de passe doit comporter au moins 6 caractères." };
    }

    // Vérifier si le username existe déjà
    const { data: existingUser } = await supabase
      .from("profiles")
      .select("id")
      .ilike("username", username)
      .maybeSingle();

    if (existingUser) {
      return { success: false, error: `Le nom d'utilisateur "${username}" est déjà utilisé.` };
    }

    let { data: rpcRes, error: rpcError } = await supabase.rpc("admin_create_responsable", {
      p_username: username,
      p_password: payload.password,
      p_full_name: payload.full_name.trim(),
      p_phone: payload.phone.trim(),
      p_wilaya: payload.wilaya,
      p_commune: payload.commune?.trim() || null,
      p_notes: payload.notes?.trim() || null,
    });

    if (rpcError && (rpcError.message?.toLowerCase().includes("jwt") || rpcError.code === "PGRST301")) {
      const { data: refreshData } = await supabase.auth.refreshSession();
      if (refreshData?.session) {
        const retry = await supabase.rpc("admin_create_responsable", {
          p_username: username,
          p_password: payload.password,
          p_full_name: payload.full_name.trim(),
          p_phone: payload.phone.trim(),
          p_wilaya: payload.wilaya,
          p_commune: payload.commune?.trim() || null,
          p_notes: payload.notes?.trim() || null,
        });
        rpcRes = retry.data;
        rpcError = retry.error;
      }
    }

    if (rpcError) {
      return { success: false, error: rpcError.message };
    }

    return { success: true, user_id: rpcRes?.user_id };
  } catch (err: any) {
    return { success: false, error: err?.message || "Erreur inattendue" };
  }
}

/**
 * Promouvoir un prospecteur existant au rang de Responsable
 */
export async function promoteProspectorToResponsable(
  prospectorId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    let { data: rpcRes, error: rpcError } = await supabase.rpc("promote_prospector_to_responsable", {
      p_user_id: prospectorId,
    });

    if (rpcError && (rpcError.message?.toLowerCase().includes("jwt") || rpcError.code === "PGRST301")) {
      const { data: refreshData } = await supabase.auth.refreshSession();
      if (refreshData?.session) {
        const retry = await supabase.rpc("promote_prospector_to_responsable", {
          p_user_id: prospectorId,
        });
        rpcRes = retry.data;
        rpcError = retry.error;
      }
    }

    if (rpcError) {
      // Fallback direct sur la table profiles si la fonction RPC n'est pas encore créée
      const { error: updErr } = await supabase
        .from("profiles")
        .update({ role: "responsable", manager_id: null, updated_at: new Date().toISOString() })
        .eq("id", prospectorId);

      if (updErr) return { success: false, error: updErr.message };
    }

    // Après promotion : migrer tous les prospects qui étaient assignés à cet utilisateur
    // vers sa gestion de responsable (manager_id = son propre id).
    // Cela garantit que sa liste personnelle reste visible dans le dashboard responsable.
    try {
      await supabase
        .from("prospects")
        .update({ manager_id: prospectorId, updated_at: new Date().toISOString() })
        .eq("assigned_to", prospectorId)
        .neq("manager_id", prospectorId);
    } catch (_) {
      // Non-bloquant : la promotion a réussi même si cette migration échoue
      console.warn("[promoteProspectorToResponsable] Impossible de migrer les prospects existants.");
    }

    // Essayer aussi via RPC (la fonction SQL fait déjà cette migration côté serveur)
    // La migration ci-dessus sert de filet de sécurité pour le cas fallback direct.

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || "Erreur promotion" };
  }
}

/**
 * Récupérer l'équipe de prospecteurs rattachée à un responsable
 */
export async function getResponsableTeam(responsableId: string): Promise<Prospector[]> {
  try {
    const { data: profiles, error } = await supabase
      .from("profiles")
      .select("id, full_name, username, phone, wilaya, commune, status, manager_id, created_at")
      .eq("role", "prospector")
      .eq("manager_id", responsableId)
      .order("created_at", { ascending: false });

    if (error) {
      console.warn("Erreur lecture équipe responsable :", error.message);
      return [];
    }

    if (!profiles || profiles.length === 0) return [];

    // Récupérer les stats par membre
    const teamWithStats = await Promise.all(
      profiles.map(async (p) => {
        const [assignedRes, trialsRes, convRes] = await Promise.all([
          supabase.from("prospects").select("*", { count: "exact", head: true }).eq("assigned_to", p.id),
          supabase.from("prospects").select("*", { count: "exact", head: true }).eq("assigned_to", p.id).eq("status", "trial"),
          supabase.from("prospects").select("*", { count: "exact", head: true }).eq("assigned_to", p.id).or("finale.eq.paid,status.eq.converted"),
        ]);

        return {
          id: p.id,
          full_name: p.full_name || "Commercial",
          username: p.username || cleanUsername(p.full_name || `user_${p.id.slice(0, 5)}`),
          phone: p.phone,
          wilaya: p.wilaya || null,
          commune: p.commune || null,
          status: (p.status as "active" | "suspended") || "active",
          role: "prospector" as const,
          manager_id: p.manager_id,
          created_at: p.created_at,
          assigned_count: assignedRes.count || 0,
          active_trials_count: trialsRes.count || 0,
          conversions_count: convRes.count || 0,
        };
      })
    );

    return teamWithStats;
  } catch (err) {
    console.error("Erreur getResponsableTeam :", err);
    return [];
  }
}

/**
 * Attribuer un lot de prospects à un Responsable (Admin -> Responsable)
 */
export async function assignProspectsToResponsable(
  prospectIds: string[],
  responsableId: string | null
): Promise<boolean> {
  if (prospectIds.length === 0) return true;

  const now = new Date().toISOString();
  const CHUNK_SIZE = 50;

  for (let i = 0; i < prospectIds.length; i += CHUNK_SIZE) {
    const chunk = prospectIds.slice(i, i + CHUNK_SIZE);
    const { error } = await supabase
      .from("prospects")
      .update({
        manager_id: responsableId,
        // Si assigné à un manager, on peut réinitialiser ou conserver assigned_to
        updated_at: now,
      })
      .in("id", chunk);

    if (error) throw new Error(error.message);
  }

  return true;
}

/**
 * Répartir un lot de prospects d'un Responsable vers un Prospecteur de son équipe
 */
export async function assignManagerProspectsToProspector(
  prospectIds: string[],
  prospectorId: string | null,
  managerId: string
): Promise<{ success: boolean; count?: number; error?: string }> {
  if (prospectIds.length === 0) return { success: true, count: 0 };

  // 1. Tenter la RPC responsable_assign_prospects (SECURITY DEFINER)
  try {
    const { data: rpcData, error: rpcError } = await supabase.rpc("responsable_assign_prospects", {
      p_prospect_ids: prospectIds,
      p_prospector_id: prospectorId || null,
    });

    if (!rpcError && rpcData?.success) {
      return { success: true, count: rpcData.updated_count };
    }

    if (rpcError) {
      console.warn("[assignManagerProspectsToProspector] RPC warning/fallback :", rpcError.message);
      // Si l'erreur est fonctionnelle (ex: ne fait pas partie de l'équipe), l'arrêter
      if (
        rpcError.message?.includes("équipe") ||
        rpcError.message?.includes("réservée") ||
        rpcError.message?.includes("Sécurité")
      ) {
        return { success: false, error: rpcError.message };
      }
    }
  } catch (err: any) {
    console.warn("[assignManagerProspectsToProspector] RPC call exception :", err);
  }

  // 2. Fallback direct update si la RPC n'est pas encore créée dans Supabase
  try {
    const now = new Date().toISOString();
    const CHUNK_SIZE = 50;
    let totalUpdated = 0;

    for (let i = 0; i < prospectIds.length; i += CHUNK_SIZE) {
      const chunk = prospectIds.slice(i, i + CHUNK_SIZE);
      const { data, error } = await supabase
        .from("prospects")
        .update({
          assigned_to: prospectorId,
          assigned_at: prospectorId ? now : null,
          manager_id: managerId,
          updated_at: now,
        })
        .in("id", chunk)
        .eq("manager_id", managerId)
        .select("id");

      if (error) {
        console.error("[assignManagerProspectsToProspector] Direct update error :", error.message);
        return { success: false, error: error.message };
      }

      totalUpdated += data?.length || 0;
    }

    if (totalUpdated === 0 && prospectIds.length > 0) {
      return {
        success: false,
        error:
          "Les commerces n'ont pas pu être attribués en base de données. Veuillez exécuter le script SQL supabase-responsables-teams.sql dans Supabase pour autoriser l'affectation par le responsable.",
      };
    }

    return { success: true, count: totalUpdated };
  } catch (err: any) {
    console.error("[assignManagerProspectsToProspector] Catch error :", err);
    return { success: false, error: err?.message || "Erreur lors de l'attribution." };
  }
}

/**
 * Supprimer un compte Responsable (Admin uniquement)
 * Détache automatiquement son équipe (les prospecteurs deviennent rattachés directement à l'Admin)
 * et libère les prospects qui lui étaient confiés.
 */
export async function deleteResponsable(
  id: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // 1. Tenter la suppression via RPC admin sécurisée
    let { error: rpcError } = await supabase.rpc("admin_delete_responsable", {
      p_user_id: id,
    });

    if (
      rpcError &&
      (rpcError.message?.toLowerCase().includes("jwt") || rpcError.code === "PGRST301")
    ) {
      try {
        const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
        if (!refreshError && refreshData.session) {
          const retry = await supabase.rpc("admin_delete_responsable", {
            p_user_id: id,
          });
          rpcError = retry.error;
        }
      } catch (_) {}
    }

    if (rpcError) {
      console.warn("[deleteResponsable] Fallback direct deletion:", rpcError.message);

      // Détacher les prospecteurs de son équipe
      await supabase
        .from("profiles")
        .update({ manager_id: null, updated_at: new Date().toISOString() })
        .eq("manager_id", id);

      // Détacher les prospects confiés à ce responsable
      await supabase
        .from("prospects")
        .update({ manager_id: null, updated_at: new Date().toISOString() })
        .eq("manager_id", id);

      // Si certains prospects lui étaient directement assignés
      await supabase
        .from("prospects")
        .update({ assigned_to: null, assigned_at: null, updated_at: new Date().toISOString() })
        .eq("assigned_to", id);

      // Nettoyer assignments et activities si existants
      try {
        await supabase.from("prospect_assignments").delete().eq("prospector_id", id);
      } catch (_) {}

      try {
        await supabase.from("prospect_activities").delete().eq("user_id", id);
      } catch (_) {}

      // Supprimer le profil
      const { error: profError } = await supabase
        .from("profiles")
        .delete()
        .eq("id", id);

      if (profError) throw new Error(profError.message);
    }

    return { success: true };
  } catch (err: any) {
    console.error("Erreur deleteResponsable :", err);
    return {
      success: false,
      error: err?.message || "Erreur lors de la suppression du responsable.",
    };
  }
}

