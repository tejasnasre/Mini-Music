import { createRoute, OpenAPIHono, z } from '@hono/zod-openapi'
import { BrowseModulesModel } from '#modules/browse/models'
import { BrowseService } from '#modules/browse/services'
import type { Routes } from '#common/types'

export class BrowseController implements Routes {
  public controller: OpenAPIHono
  private browseService: BrowseService

  constructor() {
    this.controller = new OpenAPIHono()
    this.browseService = new BrowseService()
  }

  public initRoutes() {
    this.controller.openapi(
      createRoute({
        method: 'get',
        path: '/modules',
        tags: ['Browse'],
        summary: 'Retrieve the home feed',
        description: 'Retrieve trending items, new releases, charts and featured playlists for one or more languages.',
        operationId: 'getBrowseModules',
        request: {
          query: z.object({
            language: z
              .string()
              .regex(/^[a-z]+(,[a-z]+)*$/, 'language must be a comma separated list, e.g. hindi,english')
              .optional()
              .openapi({
                title: 'Languages',
                description: 'Comma separated list of music languages',
                type: 'string',
                example: 'hindi,english',
                default: 'hindi,english'
              })
          })
        },
        responses: {
          200: {
            description: 'Successful response with the home feed',
            content: {
              'application/json': {
                schema: z.object({
                  success: z.boolean().openapi({
                    description: 'Indicates the success status of the request.',
                    type: 'boolean',
                    example: true
                  }),
                  data: BrowseModulesModel.openapi({
                    title: 'Home Feed',
                    description: 'Trending items, new releases, charts and featured playlists.'
                  })
                })
              }
            }
          },
          400: { description: 'Bad request due to an invalid language list.' },
          502: { description: 'JioSaavn did not return a home feed.' }
        }
      }),
      async (ctx) => {
        const { language } = ctx.req.valid('query')

        const response = await this.browseService.getBrowseModules({
          languages: (language || 'hindi,english').split(',')
        })

        return ctx.json({ success: true, data: response })
      }
    )
  }
}
