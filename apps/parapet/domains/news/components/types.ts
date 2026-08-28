import { NewsItemScope } from '@app/parapet/schema'

export type NewsItemScopeNoInstanceType = Pick<NewsItemScope, 'property' | 'unitType' | 'unitName'>

export type TUnit = { unitType: string, unitName: string }
