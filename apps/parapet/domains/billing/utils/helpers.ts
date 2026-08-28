import { BillingCategory, BillingReceipt } from '@app/parapet/schema'

export interface IFilters extends Pick<BillingReceipt, 'category'> {
    category?: BillingCategory
}