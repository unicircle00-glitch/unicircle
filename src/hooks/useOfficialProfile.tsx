import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface OfficialProfile {
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  bio: string | null;
  nickname: string | null;
  followers_count: number;
  is_verified: boolean;
}

export const useOfficialProfiles = () => {
  return useQuery({
    queryKey: ["official-profiles"],
    queryFn: async () => {
      const { data, error } = await supabase
        .rpc("get_official_profiles");

      if (error) {
        console.error("Error fetching official profiles:", error);
        throw error;
      }

      return data as OfficialProfile[];
    },
  });
};

export const useUniCircleProfile = () => {
  return useQuery({
    queryKey: ["unicircle-profile"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("nickname", "unicircle")
        .eq("is_official", true)
        .single();

      if (error && error.code !== "PGRST116") { // PGRST116 = no rows returned
        console.error("Error fetching UniCircle profile:", error);
        throw error;
      }

      return data;
    },
  });
};

export const useFollowOfficialProfile = () => {
  const followProfile = async (profileUserId: string) => {
    const { error } = await supabase
      .from("user_followers")
      .insert({
        user_id: (await supabase.auth.getUser()).data.user?.id,
        activity_user_id: profileUserId,
      });

    if (error) {
      console.error("Error following profile:", error);
      throw error;
    }
  };

  const unfollowProfile = async (profileUserId: string) => {
    const { error } = await supabase
      .from("user_followers")
      .delete()
      .eq("user_id", (await supabase.auth.getUser()).data.user?.id)
      .eq("activity_user_id", profileUserId);

    if (error) {
      console.error("Error unfollowing profile:", error);
      throw error;
    }
  };

  return { followProfile, unfollowProfile };
};

export const useIsFollowingProfile = (profileUserId: string | undefined) => {
  return useQuery({
    queryKey: ["is-following-profile", profileUserId],
    queryFn: async () => {
      if (!profileUserId) return false;

      const user = await supabase.auth.getUser();
      if (!user.data.user) return false;

      const { data, error } = await supabase
        .rpc("is_following_user", {
          user_id_param: user.data.user.id,
          target_user_id_param: profileUserId,
        });

      if (error) {
        console.error("Error checking follow status:", error);
        return false;
      }

      return data;
    },
    enabled: !!profileUserId,
  });
};

export const useGetFollowersCount = (profileUserId: string | undefined) => {
  return useQuery({
    queryKey: ["followers-count", profileUserId],
    queryFn: async () => {
      if (!profileUserId) return 0;

      const { data, error } = await supabase
        .rpc("get_user_followers_count", {
          target_user_id_param: profileUserId,
        });

      if (error) {
        console.error("Error getting followers count:", error);
        return 0;
      }

      return data;
    },
    enabled: !!profileUserId,
  });
};