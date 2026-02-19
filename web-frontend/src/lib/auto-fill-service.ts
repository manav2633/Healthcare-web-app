import { fetcher } from "@/services/fetcher"
import { DATA_FIELD_REGISTRY, getDataFieldByKey, getUniqueApiEndpoints } from "./data-field-registry"

export interface FormElement {
  elementType: string
  label: string
  elementKey: string
  defaultValue: string
  required: boolean
  dataField?: string
  [key: string]: any
}

export class AutoFillService {
  private cache: Map<string, any> = new Map()

  async autoFillElements(
    elements: FormElement[],
    patientId: number,
    admissionId: number
  ): Promise<Record<string, any>> {
    const filledData: Record<string, any> = {}
    const dataFieldKeys = elements
      .filter(el => el.dataField)
      .map(el => el.dataField!)
    
    console.log('Auto-fill: dataFieldKeys', dataFieldKeys)
    
    if (dataFieldKeys.length === 0) return filledData

    const apiMap = getUniqueApiEndpoints(dataFieldKeys)
    console.log('Auto-fill: apiMap', apiMap)
    
    for (const [endpoint, configs] of apiMap.entries()) {
      if (!endpoint) continue
      
      const cacheKey = `${endpoint}_${patientId}`
      let apiData = this.cache.get(cacheKey)
      
      if (!apiData) {
        try {
          const payload = configs[0].apiPayloadKey === "id" ? { id: patientId } : { patientId }
          console.log('Auto-fill: calling API', endpoint, payload)
          const response = await fetcher({ path: endpoint }, { json: payload })
          apiData = response?.data || response
          console.log('Auto-fill: API response', apiData)
          
          // Handle latestVitals if it's a string
          if (apiData?.latestVitals && typeof apiData.latestVitals === 'string') {
            try {
              apiData.latestVitals = JSON.parse(apiData.latestVitals)
            } catch (e) {
              console.error('Error parsing latestVitals:', e)
            }
          }
          
          // Calculate age from DOB if available
          if (apiData?.patientDob) {
            const dob = new Date(apiData.patientDob)
            const today = new Date()
            let age = today.getFullYear() - dob.getFullYear()
            const monthDiff = today.getMonth() - dob.getMonth()
            if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
              age--
            }
            apiData.patientAge = age.toString()
          }
          
          // Add IPD number from admissionId
          if (admissionId) {
            apiData.ipdNo = admissionId.toString()
          }
          
          this.cache.set(cacheKey, apiData)
        } catch (error) {
          console.error(`Failed to fetch ${endpoint}:`, error)
          continue
        }
      }
      
      for (const element of elements) {
        if (!element.dataField) continue
        
        const config = getDataFieldByKey(element.dataField)
        if (!config || !config.autoFill) continue
        
        if (config.apiEndpoint === endpoint) {
          const value = this.getNestedValue(apiData, config.dataPath)
          console.log(`Auto-fill: ${element.elementKey} = ${value} (from ${config.dataPath})`)
          if (value !== undefined && value !== null) {
            filledData[element.elementKey] = value
          }
        }
      }
    }
    
    elements.forEach(element => {
      if (element.dataField === "current_date" && !filledData[element.elementKey]) {
        filledData[element.elementKey] = new Date().toLocaleDateString('en-IN')
      }
    })

    console.log('Auto-fill: final filledData', filledData)
    return filledData
  }

  private getNestedValue(obj: any, path: string): any {
    if (!path) return obj
    
    // Handle alternative paths separated by |
    const paths = path.split('|')
    for (const p of paths) {
      const value = p.split('.').reduce((acc, part) => acc?.[part], obj)
      if (value !== undefined && value !== null) {
        return value
      }
    }
    return undefined
  }

  clearCache() {
    this.cache.clear()
  }
}
