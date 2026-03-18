"use client"

import { Provider } from 'react-redux'
import { store } from './store'

export const StoreProvide = ({children}:{children: React.ReactNode}) => {
    return <Provider store={store}>{children}</Provider>
}