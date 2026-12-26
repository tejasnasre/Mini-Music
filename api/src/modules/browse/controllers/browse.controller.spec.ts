import { BrowseController } from '#modules/browse/controllers'
import { BrowseModulesModel } from '#modules/browse/models'
import { beforeAll, describe, expect, it } from 'vitest'
import type { z } from 'zod'

describe('BrowseController', () => {
  let browseController: BrowseController

  beforeAll(() => {
    browseController = new BrowseController()
    browseController.initRoutes()
  })

  it('retrieve the home feed for several languages', async () => {
    const response = await browseController.controller.request('/modules?language=hindi,english')

    const { data } = (await response.json()) as { data: z.infer<typeof BrowseModulesModel> }
    expect(() => BrowseModulesModel.parse(data)).not.toThrow()
    expect(new Set(data.newReleases.map((item) => item.language))).toEqual(new Set(['hindi', 'english']))
  })

  it('retrieve the home feed without a language', async () => {
    const response = await browseController.controller.request('/modules')

    const { data } = (await response.json()) as { data: z.infer<typeof BrowseModulesModel> }
    expect(() => BrowseModulesModel.parse(data)).not.toThrow()
  })

  it('reject a language list that is not plain words', async () => {
    const response = await browseController.controller.request('/modules?language=hindi;%20path=/')

    expect(response.status).toBe(400)
  })
})
