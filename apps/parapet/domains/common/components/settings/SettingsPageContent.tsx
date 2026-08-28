import React from 'react'

import { TabItem } from '@parapet/ui'

import { TabsPageContent } from '@condo/domains/common/components/TabsPageContent'


type PageContentProps = {
    settingsTabs: TabItem[]
    availableTabs: string[]
}

// TODO(DOMA-12166): use TabsPageContent instead of SettingsPageContent and remove SettingsPageContent
export const SettingsPageContent: React.FC<PageContentProps> = ({ settingsTabs, availableTabs }) => {
    return <TabsPageContent
        tabItems={settingsTabs}
        availableTabs={availableTabs}
    />
}
