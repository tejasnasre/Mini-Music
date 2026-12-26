import { createImageLinks } from '#common/helpers'
import { createAlbumPayload } from '#modules/albums/helpers'
import { createSongPayload } from '#modules/songs/helpers'
import type { AlbumAPIResponseModel } from '#modules/albums/models'
import type {
  BrowseItemAPIResponseModel,
  BrowseItemModel,
  BrowseModulesAPIResponseModel,
  BrowseModulesModel,
  BrowsePlaylistAPIResponseModel,
  BrowsePlaylistModel
} from '#modules/browse/models'
import type { SongAPIResponseModel } from '#modules/songs/models'
import type { z } from 'zod'

export const createBrowsePlaylistPayload = (
  playlist: z.infer<typeof BrowsePlaylistAPIResponseModel>
): z.infer<typeof BrowsePlaylistModel> => ({
  id: playlist.id,
  name: playlist.title,
  type: playlist.type,
  subtitle: playlist.subtitle || null,
  language: playlist.language || null,
  songCount: playlist.more_info?.song_count ? Number(playlist.more_info.song_count) : null,
  followerCount: playlist.more_info?.follower_count ? Number(playlist.more_info.follower_count) : null,
  url: playlist.perma_url,
  image: createImageLinks(playlist.image)
})

// the feed mixes songs, albums and playlists in one list; anything else (shows, radio) is dropped
const createBrowseItemPayload = (
  item: z.infer<typeof BrowseItemAPIResponseModel>
): z.infer<typeof BrowseItemModel>[] => {
  switch (item.type) {
    case 'song':
      return [createSongPayload(item as z.infer<typeof SongAPIResponseModel>)]
    case 'album':
      return [createAlbumPayload(item as z.infer<typeof AlbumAPIResponseModel>)]
    case 'playlist':
      return [createBrowsePlaylistPayload(item as z.infer<typeof BrowsePlaylistAPIResponseModel>)]
    default:
      return []
  }
}

export const createBrowseModulesPayload = (
  modules: z.infer<typeof BrowseModulesAPIResponseModel>
): z.infer<typeof BrowseModulesModel> => ({
  trending: modules.new_trending.flatMap(createBrowseItemPayload),
  newReleases: modules.new_albums?.flatMap(createBrowseItemPayload) || [],
  charts: modules.charts?.map(createBrowsePlaylistPayload) || [],
  playlists: modules.top_playlists?.map(createBrowsePlaylistPayload) || []
})
