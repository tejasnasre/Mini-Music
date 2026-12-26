import { GetBrowseModulesUseCase, type GetBrowseModulesArgs } from '#modules/browse/use-cases'

export class BrowseService {
  private readonly getBrowseModulesUseCase: GetBrowseModulesUseCase

  constructor() {
    this.getBrowseModulesUseCase = new GetBrowseModulesUseCase()
  }

  getBrowseModules = (args: GetBrowseModulesArgs) => {
    return this.getBrowseModulesUseCase.execute(args)
  }
}
