import getConfig from 'next/config'


const { publicRuntimeConfig: { runtimeTranslations } } = getConfig()

export async function messagesImporter (locale: string) {
    const localeData = await import(`@app/parapet/lang/${locale}/${locale}`)

    const customLocaleData = await import(`@app/parapet/lang/${locale}/${locale}.custom`)

    return {
        ...localeData.default,
        ...(customLocaleData ? customLocaleData.default : null),
        ...(runtimeTranslations?.[locale] ? runtimeTranslations[locale] : null),
    }
}
