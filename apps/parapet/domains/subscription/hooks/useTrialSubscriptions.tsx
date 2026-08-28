import { useGetOrganizationTrialSubscriptionsQuery } from '@app/parapet/gql'

import { useOrganization } from '@parapet/next/organization'

export const useTrialSubscriptions = () => {
    const { organization } = useOrganization()

    const {
        data: trialSubscriptionsData,
        loading: trialSubscriptionsLoading,
        refetch: refetchTrialSubscriptions,
    } = useGetOrganizationTrialSubscriptionsQuery({
        variables: {
            organizationId: organization?.id,
        },
        skip: !organization?.id,
    })

    const trialSubscriptions = trialSubscriptionsData?.trialSubscriptions || []

    return {
        trialSubscriptions,
        isLoading: trialSubscriptionsLoading,
        refetch: refetchTrialSubscriptions,
    }
}
