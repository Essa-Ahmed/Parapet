import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react'

import { CHAT_WITH_CONDO_FLOW_TYPE } from '@condo/domains/ai/constants'
import { LocalStorageManager } from '@condo/domains/common/utils/localStorageManager'

interface AIContextType {
    isAIOverlayOpen: boolean
    aiOverlayWidth: number
    activeFlowType: string
    openAIOverlay: (flowType?: string) => void
    closeAIOverlay: () => void
    setAIOverlayWidth: (width: number) => void
}

const AIContext = createContext<AIContextType | undefined>(undefined)

export const useAIContext = () => {
    const context = useContext(AIContext)
    if (!context) {
        throw new Error('useAIContext must be used within an AIProvider')
    }
    return context
}

export const AIProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const storage = new LocalStorageManager<number>()
    
    const [isAIOverlayOpen, setIsAIOverlayOpen] = useState(false)
    const [activeFlowType, setActiveFlowType] = useState<string>(CHAT_WITH_CONDO_FLOW_TYPE)
    const [aiOverlayWidth, setAIOverlayWidthState] = useState(() => {
        return storage.getItem('ai-assistant-overlay-width') || 300
    })

    const setAIOverlayWidth = (width: number) => {
        setAIOverlayWidthState(width)
        storage.setItem('ai-assistant-overlay-width', width)
    }

    const openAIOverlay = useCallback((flowType: string = CHAT_WITH_CONDO_FLOW_TYPE) => {
        setActiveFlowType(flowType)
        setIsAIOverlayOpen(true)
    }, [])
    const closeAIOverlay = useCallback(() => setIsAIOverlayOpen(false), [])

    return (
        <AIContext.Provider value={{ isAIOverlayOpen, aiOverlayWidth, activeFlowType, openAIOverlay, closeAIOverlay, setAIOverlayWidth }}>
            {children}
        </AIContext.Provider>
    )
}
