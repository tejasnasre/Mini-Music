import { Endpoints } from '#common/constants'
import { ApiContextEnum } from '#common/enums'
import { useFetch } from '#common/helpers'
import { createSongPayload } from '#modules/songs/helpers'
import { CreateSongStationUseCase } from '#modules/songs/use-cases'
import { HTTPException } from 'hono/http-exception'
import type { IUseCase } from '#common/types'
import type { SongAPIResponseModel, SongModel, SongSuggestionAPIResponseModel } from '#modules/songs/models'
import type { z } from 'zod'

export interface GetSongSuggestionsArgs {
  songId: string
  limit: number
}

export class GetSongSuggestionsUseCase implements IUseCase<GetSongSuggestionsArgs, z.infer<typeof SongModel>[]> {
  private readonly createSongStation: CreateSongStationUseCase

  constructor() {
    this.createSongStation = new CreateSongStationUseCase()
  }

  async execute({ songId, limit }: GetSongSuggestionsArgs) {
    const radio = await this.getRadioSongs(songId, limit).catch(() => [])
    if (radio.length) return radio

    // JioSaavn's radio finds no songs when it is asked from Cloudflare, but its recommendations work there
    const { data, ok } = await useFetch<Record<string, z.infer<typeof SongAPIResponseModel>[]>>({
      endpoint: Endpoints.songs.recommendations,
      params: { pid: songId },
      context: ApiContextEnum.ANDROID
    })

    const songs = data?.[songId]

    if (!ok || !Array.isArray(songs) || !songs.length) {
      throw new HTTPException(404, { message: `no suggestions found for the given song` })
    }

    return songs.slice(0, limit).map((song) => createSongPayload(song))
  }

  private async getRadioSongs(songId: string, limit: number) {
    const stationId = await this.createSongStation.execute(songId)

    const { data, ok } = await useFetch<z.infer<typeof SongSuggestionAPIResponseModel>>({
      endpoint: Endpoints.songs.suggestions,
      params: {
        stationid: stationId,
        k: limit
      },
      context: ApiContextEnum.ANDROID
    })

    if (!data || !ok) return []

    const { stationid, ...suggestions } = data

    return Object.values(suggestions)
      .filter((element) => element?.song)
      .map((element) => createSongPayload(element.song))
      .slice(0, limit)
  }
}
