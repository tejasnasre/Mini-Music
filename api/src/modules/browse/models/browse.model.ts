import { DownloadLinkModel } from '#common/models'
import { AlbumAPIResponseModel, AlbumModel } from '#modules/albums/models'
import { SongAPIResponseModel, SongModel } from '#modules/songs/models'
import { z } from 'zod'

export const BrowsePlaylistAPIResponseModel = z.object({
  id: z.string(),
  title: z.string(),
  subtitle: z.string(),
  type: z.string(),
  perma_url: z.string(),
  image: z.string(),
  language: z.string().optional(),
  more_info: z
    .object({
      song_count: z.string().optional(),
      follower_count: z.string().optional()
    })
    .optional()
})

export const BrowseItemAPIResponseModel = z.union([
  SongAPIResponseModel,
  AlbumAPIResponseModel,
  BrowsePlaylistAPIResponseModel
])

export const BrowseModulesAPIResponseModel = z.object({
  new_trending: z.array(BrowseItemAPIResponseModel),
  new_albums: z.array(BrowseItemAPIResponseModel),
  charts: z.array(BrowsePlaylistAPIResponseModel),
  top_playlists: z.array(BrowsePlaylistAPIResponseModel)
})

export const BrowsePlaylistModel = z.object({
  id: z.string(),
  name: z.string(),
  type: z.string(),
  subtitle: z.string().nullable(),
  language: z.string().nullable(),
  songCount: z.number().nullable(),
  followerCount: z.number().nullable(),
  url: z.string(),
  image: z.array(DownloadLinkModel)
})

export const BrowseItemModel = z.union([SongModel, AlbumModel, BrowsePlaylistModel])

export const BrowseModulesModel = z.object({
  trending: z.array(BrowseItemModel),
  newReleases: z.array(BrowseItemModel),
  charts: z.array(BrowsePlaylistModel),
  playlists: z.array(BrowsePlaylistModel)
})
