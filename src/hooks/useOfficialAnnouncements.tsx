import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import { toast } from "sonner";

export interface OfficialAnnouncement {
  id: string;
  title: string;
  message: string;
  announcement_type: string;
  image_url?: string;
  link_url?: string;
  link_title?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateAnnouncementData {
  title: string;
  message: string;
  announcement_type?: string;
  image_url?: string;
  link_url?: string;
  link_title?: string;
}

export interface UpdateAnnouncementData extends CreateAnnouncementData {
  id: string;
}

// Hook to fetch official announcements for a profile with real-time updates
export const useOfficialAnnouncements = (profileUserId?: string) => {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["official-announcements", profileUserId],
    queryFn: async () => {
      if (!profileUserId) return [];

      const { data, error } = await supabase.rpc("get_official_announcements", {
        profile_user_id: profileUserId,
      });

      if (error) {
        console.error("Error fetching official announcements:", error);
        throw error;
      }

      return data as OfficialAnnouncement[];
    },
    enabled: !!profileUserId,
  });

  // Real-time subscription for announcements updates
  useEffect(() => {
    if (!profileUserId) return;

    const channel = supabase
      .channel(`announcements-${profileUserId}-realtime`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'official_announcements',
          filter: `user_id=eq.${profileUserId}`
        },
        (payload) => {
          console.log('Nuova comunicazione:', payload);
          refetch();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE', 
          schema: 'public',
          table: 'official_announcements',
          filter: `user_id=eq.${profileUserId}`
        },
        (payload) => {
          console.log('Comunicazione aggiornata:', payload);
          refetch();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public', 
          table: 'official_announcements',
          filter: `user_id=eq.${profileUserId}`
        },
        (payload) => {
          console.log('Comunicazione eliminata:', payload);
          refetch();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profileUserId, refetch]);

  return { data, isLoading, error, refetch };
};

// Hook to manage official announcements (create, update, delete)
export const useManageOfficialAnnouncements = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const createAnnouncement = useMutation({
    mutationFn: async (data: CreateAnnouncementData) => {
      if (!user?.id) throw new Error("User not authenticated");

      const { data: result, error } = await supabase
        .from("official_announcements")
        .insert({
          user_id: user.id,
          title: data.title,
          message: data.message,
          announcement_type: data.announcement_type || "general",
          image_url: data.image_url,
          link_url: data.link_url,
          link_title: data.link_title,
        })
        .select()
        .single();

      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["official-announcements"] });
      toast.success("Comunicazione ufficiale creata con successo");
    },
    onError: (error) => {
      console.error("Error creating announcement:", error);
      toast.error("Errore durante la creazione della comunicazione");
    },
  });

  const updateAnnouncement = useMutation({
    mutationFn: async (data: UpdateAnnouncementData) => {
      const { id, ...updateData } = data;
      
      const { data: result, error } = await supabase
        .from("official_announcements")
        .update(updateData)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["official-announcements"] });
      toast.success("Comunicazione aggiornata con successo");
    },
    onError: (error) => {
      console.error("Error updating announcement:", error);
      toast.error("Errore durante l'aggiornamento della comunicazione");
    },
  });

  const deleteAnnouncement = useMutation({
    mutationFn: async (announcementId: string) => {
      const { error } = await supabase
        .from("official_announcements")
        .update({ is_active: false })
        .eq("id", announcementId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["official-announcements"] });
      toast.success("Comunicazione eliminata con successo");
    },
    onError: (error) => {
      console.error("Error deleting announcement:", error);
      toast.error("Errore durante l'eliminazione della comunicazione");
    },
  });

  return {
    createAnnouncement: createAnnouncement.mutateAsync,
    updateAnnouncement: updateAnnouncement.mutateAsync,
    deleteAnnouncement: deleteAnnouncement.mutateAsync,
    isCreating: createAnnouncement.isPending,
    isUpdating: updateAnnouncement.isPending,
    isDeleting: deleteAnnouncement.isPending,
  };
};

// Hook to get user's own announcements for management
export const useMyOfficialAnnouncements = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["my-official-announcements", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];

      const { data, error } = await supabase
        .from("official_announcements")
        .select("*")
        .eq("user_id", user.id)
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as OfficialAnnouncement[];
    },
    enabled: !!user?.id,
  });
};