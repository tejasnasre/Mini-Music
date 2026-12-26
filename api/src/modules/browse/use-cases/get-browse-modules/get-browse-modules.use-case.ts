import { Endpoints } from '#common/constants'
import { useFetch } from '#common/helpers'
import { createBrowseModulesPayload } from '#modules/browse/helpers'
import { HTTPException } from 'hono/http-exception'
import type { IUseCase } from '#common/types'
import type { BrowseModulesAPIResponseModel, BrowseModulesModel } from '#modules/browse/models'
import type { z } from 'zod'

export interface GetBrowseModulesArgs {
  languages: string[]
}

export class GetBrowseModulesUseCase implements IUseCase<GetBrowseModulesArgs, z.infer<typeof BrowseModulesModel>> {
  constructor() {}

  async execute({ languages }: GetBrowseModulesArgs) {
    const { data } = await useFetch<z.infer<typeof BrowseModulesAPIResponseModel>>({
      endpoint: Endpoints.modules,
      params: {},
      // JioSaavn picks the feed language from this cookie and ignores a query parameter
      headers: { Cookie: `L=${encodeURIComponent(languages.join(','))}` }
    })

    if (!data?.new_trending) throw new HTTPException(502, { message: 'could not load the home feed' })

    return createBrowseModulesPayload(data)
  }
}
