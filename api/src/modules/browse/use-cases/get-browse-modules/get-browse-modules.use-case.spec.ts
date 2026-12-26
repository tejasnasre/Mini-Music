import { BrowseModulesModel } from '#modules/browse/models'
import { GetBrowseModulesUseCase } from '#modules/browse/use-cases'
import { beforeAll, describe, expect, it } from 'vitest'

describe('GetBrowseModules', () => {
  let getBrowseModulesUseCase: GetBrowseModulesUseCase

  beforeAll(() => {
    getBrowseModulesUseCase = new GetBrowseModulesUseCase()
  })

  it('should get the home feed', async () => {
    const modules = await getBrowseModulesUseCase.execute({ languages: ['english'] })

    expect(() => BrowseModulesModel.parse(modules)).not.toThrow()
    expect(modules.trending.length).toBeGreaterThan(0)
    expect(modules.charts.length).toBeGreaterThan(0)
  })

  it('should return new releases in the requested language', async () => {
    const [punjabi, tamil] = await Promise.all([
      getBrowseModulesUseCase.execute({ languages: ['punjabi'] }),
      getBrowseModulesUseCase.execute({ languages: ['tamil'] })
    ])

    expect(new Set(punjabi.newReleases.map((item) => item.language))).toEqual(new Set(['punjabi']))
    expect(new Set(tamil.newReleases.map((item) => item.language))).toEqual(new Set(['tamil']))
  })
})
