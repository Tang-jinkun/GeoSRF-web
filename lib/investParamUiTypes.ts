/**
 * InVEST Parameter UI Type Resolver
 *
 * InVEST officially defines all its arg types as JSON Schema "string",
 * but semantically they can be rasters, vectors, CSVs, directories, numbers, etc.
 *
 * This module resolves the *display/UI type* for each parameter based on:
 *   1. Explicit override map (highest priority)
 *   2. Naming-convention inference rules
 *   3. The raw backend type as fallback
 *
 * The resolved UI type drives which widget is shown in the run form.
 */

export type UiParamType =
  | 'raster'      // GeoTIFF / raster file → file picker (raster filter)
  | 'vector'      // Shapefile / GeoPackage / GeoJSON → file picker (vector filter)
  | 'csv'         // CSV / biophysical table → file picker (csv filter)
  | 'file'        // Generic file → file picker (no filter)
  | 'directory'   // Folder path → folder picker
  | 'integer'     // Integer number → numeric input
  | 'number'      // Float / ratio → numeric input
  | 'boolean'     // Checkbox
  | 'string'      // Free-text input (suffix, label…)

// ─── Explicit overrides per parameter name ───────────────────────────────────
// These take priority over naming-convention inference.

const EXPLICIT_OVERRIDES: Record<string, UiParamType> = {
  // ── Directories ──
  workspace_dir:  'directory',

  // ── Rasters ──
  dem_path:                       'raster',
  lulc_path:                      'raster',
  lulc_bas_path:                  'raster',
  lulc_cur_path:                  'raster',
  lulc_fut_path:                  'raster',
  lulc_raster_path:               'raster',
  landcover_raster_path:          'raster',
  precipitation_path:             'raster',
  monthly_precip_path:            'raster',
  eto_path:                       'raster',
  monthly_eto_path:               'raster',
  ref_eto_raster_path:            'raster',
  pawc_path:                      'raster',
  depth_to_root_rest_layer_path:  'raster',
  erosivity_path:                 'raster',
  erodibility_path:               'raster',
  soil_group_path:                'raster',
  bathymetry_raster_path:         'raster',
  population_raster_path:         'raster',

  // ── Vectors ──
  watersheds_path:        'vector',
  aoi_path:               'vector',
  aoi_vector_path:        'vector',
  outlet_vector_path:     'vector',
  landmass_vector_path:   'vector',
  ecosystems_vector_path: 'vector',
  stressors_vector_path:  'vector',

  // ── CSV / Tables ──
  carbon_pools_path:              'csv',
  biophysical_table_path:         'csv',
  threats_table_path:             'csv',
  sensitivity_table_path:         'csv',
  exposure_csv_path:              'csv',
  consequence_csv_path:           'csv',
  habitat_table_path:             'csv',
  landcover_to_crop_table_path:   'csv',
  fertilization_rate_table_path:  'csv',
  lulc_lookup_table_path:         'csv',
  landcover_transitions_table:    'csv',
  landcover_snapshot_csv:         'csv',
  landcover_csv_path:             'csv',
  // NB: despite its name, observed/percentile/regression "raster_table" args are
  // actually CSV files that reference rasters – treat as csv
  percentile_yield_csv_table:     'csv',
  climate_bin_raster_table:       'csv',
  observed_yield_raster_table:    'csv',
  regression_yield_csv_table:     'csv',

  // ── Generic files ──
  wave_data_path: 'file',
  wind_data_path: 'file',

  // ── Integers ──
  n_workers:      'integer',
  flow_threshold: 'integer',
  analysis_year:  'integer',

  // ── Numbers ──
  seasonality_constant: 'number',

  // ── Plain strings ──
  results_suffix: 'string',
}

// ─── Naming-convention inference ─────────────────────────────────────────────

function inferByName(name: string): UiParamType | null {
  const n = name.toLowerCase()

  // Directory patterns
  if (n === 'workspace_dir' || n.endsWith('_dir'))           return 'directory'

  // Raster patterns
  if (n.endsWith('_raster_path'))                            return 'raster'
  if (/^(dem|lulc|lulc_\w+|precip|precipitation|eto|pawc|erosivity|erodibility|soil_group|population_raster)_path$/.test(n)) return 'raster'

  // Vector patterns
  if (n.endsWith('_vector_path'))                            return 'vector'
  if (n.endsWith('_shapefile') || n.endsWith('_shp'))        return 'vector'

  // CSV / table patterns
  if (n.endsWith('_table_path') || n.endsWith('_csv_path'))  return 'csv'
  if (n.endsWith('_table') || n.endsWith('_csv'))            return 'csv'
  if (n.endsWith('_biophysical_path') || n.endsWith('_pools_path')) return 'csv'

  // Generic file path
  if (n.endsWith('_path'))                                   return 'file'

  return null
}

// ─── Backend type → UI type fallback ─────────────────────────────────────────

function backendTypeToUiType(backendType: string): UiParamType {
  const t = backendType.toLowerCase()
  if (t === 'raster')    return 'raster'
  if (t === 'vector')    return 'vector'
  if (t === 'csv')       return 'csv'
  if (t === 'file')      return 'file'
  if (t === 'directory' || t === 'folder' || t === 'working_dir' || t === 'dir') return 'directory'
  if (t === 'integer')   return 'integer'
  if (t === 'number' || t === 'ratio' || t === 'float') return 'number'
  if (t === 'boolean' || t === 'bool') return 'boolean'
  return 'string'
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Resolve what UI widget to render for a model parameter.
 *
 * @param paramName  - The InVEST arg key, e.g. "carbon_pools_path"
 * @param backendType - The type string stored in the database, e.g. "string"
 */
export function resolveUiType(paramName: string, backendType: string): UiParamType {
  // 1. Explicit override table
  const override = EXPLICIT_OVERRIDES[paramName]
  if (override) return override

  // 2. Naming-convention inference
  const inferred = inferByName(paramName)
  if (inferred) return inferred

  // 3. Backend type fallback
  return backendTypeToUiType(backendType)
}

// Convenience type guards
export const isFileUiType      = (t: UiParamType) => t === 'raster' || t === 'vector' || t === 'csv' || t === 'file'
export const isDirectoryUiType = (t: UiParamType) => t === 'directory'
export const isNumericUiType   = (t: UiParamType) => t === 'number' || t === 'integer'
export const isBoolUiType      = (t: UiParamType) => t === 'boolean'

/** Returns the file accept string for <input type="file"> */
export function getFileAccept(uiType: UiParamType): string | undefined {
  if (uiType === 'raster') return '.tif,.tiff,.img,.vrt'
  if (uiType === 'vector') return '.shp,.gpkg,.geojson,.kml,.kmz'
  if (uiType === 'csv')    return '.csv,.tsv'
  return undefined
}

/** Returns extension filter list for the AssetPickerDialog */
export function getPickerFilterExts(uiType: UiParamType): string[] | undefined {
  if (uiType === 'raster') return ['tif', 'tiff', 'img', 'vrt']
  if (uiType === 'vector') return ['shp', 'gpkg', 'geojson', 'kml', 'kmz']
  if (uiType === 'csv')    return ['csv', 'tsv']
  return undefined
}
