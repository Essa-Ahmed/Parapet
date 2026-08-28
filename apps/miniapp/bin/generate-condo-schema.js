const { generateCondoSchema } = require('@parapet/codegen/generate-condo-schema')

const { CONDO_CONFIG } = require('@miniapp/domains/condo/gql')


generateCondoSchema(CONDO_CONFIG)
