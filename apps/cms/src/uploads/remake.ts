import { getPayload } from 'payload'

import config from '../payload.config'
import { remakeImageSizes } from './remakeImageSizes'

const payload = await getPayload({ config })
const { remade, failed } = await remakeImageSizes(payload)
payload.logger.info(`image sizes: ${remade} pictures done${failed ? `, ${failed} failed` : ''}`)
process.exit(failed ? 1 : 0)
