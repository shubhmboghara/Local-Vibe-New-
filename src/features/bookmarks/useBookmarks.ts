import { useMemo } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { bookmarksApi } from "@/lib/api/bookmarks.api"
import { queryKeys } from "@/lib/api/queryKeys"
import { useAuth } from "@/app/providers/AuthProvider"

export function useSavedIds() {
  const { isAuthenticated } = useAuth()
  const query = useQuery({
    queryKey: queryKeys.bookmarks.ids,
    queryFn: ({ signal }) => bookmarksApi.getSavedIds(signal),
    enabled: isAuthenticated,
    staleTime: 60 * 1000,
  })

  const savedSet = useMemo(
    () => new Set(query.data?.ids ?? []),
    [query.data?.ids]
  )

  return {
    ...query,
    savedSet,
  }
}

export function useToggleBookmark() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (itemId: string) => bookmarksApi.toggle(itemId),
    onMutate: async (itemId) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.bookmarks.ids })
      const previous = queryClient.getQueryData<{ ids: string[] }>(
        queryKeys.bookmarks.ids
      )

      const currentIds = previous?.ids ?? []
      const exists = currentIds.includes(itemId)
      const nextIds = exists
        ? currentIds.filter((id) => id !== itemId)
        : [...currentIds, itemId]

      queryClient.setQueryData(queryKeys.bookmarks.ids, { ids: nextIds })
      return { previous }
    },
    onSuccess: (res) => {
      toast.success(res.saved ? "Saved to your bookmarks." : "Removed from bookmarks.")
      queryClient.invalidateQueries({ queryKey: queryKeys.bookmarks.feed })
    },
    onError: (err, _itemId, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKeys.bookmarks.ids, context.previous)
      }
      toast.error(err instanceof Error ? err.message : "Could not update bookmark.")
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.bookmarks.ids })
    },
  })
}
