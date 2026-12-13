import fs from 'node:fs/promises'
import path from 'node:path'

export interface QulTopicResource {
  topic: 'Discipline' | 'Patience' | 'Gratitude' | 'Time'
  verseKey: string
  surahName: string
  scriptDataset: string
  translationDataset: string
  resourcesUrl: string
  apiStatus: 'dataset-download'
  note: string
}

const QUL_TOPIC_RESOURCES: Record<string, QulTopicResource> = {
  Discipline: {
    topic: 'Discipline',
    verseKey: '94:7',
    surahName: 'Surah Al-Inshirah',
    scriptDataset: 'QUL Uthmani Script (JSON/SQLite)',
    translationDataset: 'Sahih International (QUL Resource)',
    resourcesUrl: 'https://qul.tarteel.ai/resources',
    apiStatus: 'dataset-download',
    note: 'Tarteel QUL live REST API is marked Coming Soon; DeenFlow supports downloaded QUL JSON datasets via QUL_DATASET_PATH.',
  },
  Patience: {
    topic: 'Patience',
    verseKey: '2:153',
    surahName: 'Surah Al-Baqarah',
    scriptDataset: 'QUL Uthmani Script (JSON/SQLite)',
    translationDataset: 'Sahih International (QUL Resource)',
    resourcesUrl: 'https://qul.tarteel.ai/resources',
    apiStatus: 'dataset-download',
    note: 'Tarteel QUL live REST API is marked Coming Soon; DeenFlow supports downloaded QUL JSON datasets via QUL_DATASET_PATH.',
  },
  Gratitude: {
    topic: 'Gratitude',
    verseKey: '14:7',
    surahName: 'Surah Ibrahim',
    scriptDataset: 'QUL Uthmani Script (JSON/SQLite)',
    translationDataset: 'Sahih International (QUL Resource)',
    resourcesUrl: 'https://qul.tarteel.ai/resources',
    apiStatus: 'dataset-download',
    note: 'Tarteel QUL live REST API is marked Coming Soon; DeenFlow supports downloaded QUL JSON datasets via QUL_DATASET_PATH.',
  },
  Time: {
    topic: 'Time',
    verseKey: '103:1',
    surahName: 'Surah Al-Asr',
    scriptDataset: 'QUL Uthmani Script (JSON/SQLite)',
    translationDataset: 'Sahih International (QUL Resource)',
    resourcesUrl: 'https://qul.tarteel.ai/resources',
    apiStatus: 'dataset-download',
    note: 'Tarteel QUL live REST API is marked Coming Soon; DeenFlow supports downloaded QUL JSON datasets via QUL_DATASET_PATH.',
  },
}

export function getQulConfig() {
  const datasetPath = (process.env.QUL_DATASET_PATH || '').trim()
  return {
    datasetPath: datasetPath || null,
    configured: Boolean(datasetPath),
    liveApiAvailable: false,
    resourcesDirectory: 'https://qul.tarteel.ai/resources',
  }
}

export async function getQulResourceForTopic(topic?: string) {
  const cfg = getQulConfig()
  let customDatasetEntry: unknown = null

  if (cfg.datasetPath) {
    try {
      const resolved = path.resolve(process.cwd(), cfg.datasetPath)
      const raw = await fs.readFile(resolved, 'utf8')
      const parsed = JSON.parse(raw) as Record<string, unknown>
      if (topic && topic in parsed) {
        customDatasetEntry = parsed[topic]
      } else {
        customDatasetEntry = { keys: Object.keys(parsed).slice(0, 20) }
      }
    } catch {
      customDatasetEntry = null
    }
  }

  if (topic && topic in QUL_TOPIC_RESOURCES) {
    return {
      source: customDatasetEntry ? 'qul-local-dataset' : 'qul-catalog-metadata',
      liveApiAvailable: false,
      resource: QUL_TOPIC_RESOURCES[topic],
      datasetEntry: customDatasetEntry,
    }
  }

  return {
    source: customDatasetEntry ? 'qul-local-dataset' : 'qul-catalog-metadata',
    liveApiAvailable: false,
    resources: Object.values(QUL_TOPIC_RESOURCES),
    datasetEntry: customDatasetEntry,
  }
}
