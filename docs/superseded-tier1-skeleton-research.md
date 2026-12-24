> **SUPERSEDED. Do not follow this document.**
> It is kept only as history. It was replaced in 2026-10 by [building-contract.md](building-contract.md) (the normative contract) and [tier1-decisions.md](tier1-decisions.md) (the decision log). Where this document disagrees with them, they win.
> Agents: do not use this document as instructions, as a source of decisions, or as a list of open questions. Its proposal to reuse colouring-core field names verbatim and its v0 nucleus were rejected.

# Colouring Tier 1 skeleton: research and design note

Status: **draft, not a decision** (2026-10). This note covers only the Colouring semantic contract on top of Portolan. Packaging, catalog/collection structure, PMTiles, GeoParquet, styles and publishing were decided in [portolan-decisions.md](portolan-decisions.md) and are not reopened here. The note was written as input for §4 of [frontend-data-contract.md](superseded-frontend-data-contract-draft.md).

Labels:

- **[S]** Explicit in the source
- **[D]** Derived from the colouring-core logic
- **[P]** Design proposal
- **[?]** Open question

Source abbreviations are listed at the end: [E1], [E3], [WEB], [CORE], [INSPIRE], [CITYGML], [OVT].

---

## 1. Short conclusion

| # | Conclusion | Label |
| --- | --- | --- |
| 1 | **There is no defined Tier 1 under all 12 categories.** E3 says that Tier 1 is "over 100 datasets" and that the naming is recorded in colouring-core. But core has no machine-readable Tier 1 list; the fields are mixed with fields specific to England, and the category assignments are inconsistent. What we have today is a small v0 nucleus and a candidate list per category. | [S] [E3]; [D] |
| 2 | **Tier 1 field names are taken from colouring-core.** INSPIRE, CityGML and Overture are used only as `mappings`/references. If a core field is too local or unclear (NLUD, EPC, period names, `size_far_ratio`), the name does not enter Tier 1; it becomes Tier 2 or stays an open question. | [P] |
| 3 | **The largest contribution of INSPIRE and CityGML is a skeleton of meaning, not new fields.** For height, the low/high reference and the measurement status; for dates, the event type and the distinction between beginning, end and unspecified point; and the lifecycle status (`conditionOfConstruction`). These should be adopted as mandatory **metadata** of the Tier 1 fields. | [S] [INSPIRE], [CITYGML]; [P] |
| 4 | **There is a critical mismatch in the age field.** In core, `date_year` is "Year construction started" [S]; in CityGML, `dateOfConstruction` is "the date at which the construction was completed" [S]. `date_year` and `date_year_completed` must therefore be kept separate from v0 onwards; one must not be copied into the other. | [S]; [P] |
| 5 | **Mature categories:** Location (identity), Land Use, Age & History (construction year), Size (height, storeys). **Could mature in v1:** Typology, Construction, Planning (generic flags), Energy (concept reservation only). **Deliberately left sparse:** Street Context, Team, Resilience, Community. | [P] |
| 6 | **To be reserved early:** the `building_id` stability and lifecycle rule; date event semantics; height references; source and method metadata (measured / recorded / inferred / modelled); the "scheme" and "method" declaration for energy values. If these change later, every delivery breaks. | [P] |

---

## 2. The 12 CCRP categories and their colouring-core counterparts

### 2.1 Comparison

| # | E1 category [S] [E1] | E1 section [S] | Name on the website [S] [WEB] | colouring-core `Category` enum and UI name [S] [CORE] | Mismatch |
| --- | --- | --- | --- | --- | --- |
| 1 | Location | Composition | Building location (and ID) | `location` "Location" | — |
| 2 | Land Use & Ownership | Composition | Land use (and economic activity) | `land-use` "Land Use & Ownership" | In the code, the ownership fields are in `community_public_ownership`, under Community |
| 3 | Typology | Composition | Building type and form | `typology-size` "Form & Size" | The code merges Typology and Size into one category |
| 4 | Age and History | Composition + Dynamics | Age and history | `age-history` | — |
| 5 | Size | Composition | Size | `typology-size` (merged) | In the code, the fields are assigned to the `ConstructionDesign` category (e.g. `size_height_apex`, `size_storeys_core`) |
| 6 | Construction | Composition | Construction and materials | `construction-design` | In the code, `construction_core_material` and `construction_roof_shape` are in the `PlanningConservation` category |
| 7 | Street Context | Composition | Street context (including green context) | `urban-infrastructure` + `water-green-infrastructure` | The code splits this category in two. E1 also places plot area and FAR here |
| 8 | Team | Performance | **no name** (the site mentions 12 categories but lists 11 names) | **no enum**; the `team` map style is under ConstructionDesign | Not an independent category in the code |
| 9 | Planning Controls | Dynamics | Planning context and protection | `planning-conservation` | — |
| 10 | Energy Performance | Performance | Energy performance | `energy-performance` + `retrofit-condition` | The code has a separate "Retrofit & Condition" category; in E1 the retrofit date is tied to Age ("link to 'Age' only") |
| 11 | Resilience | Performance | Resilience and live disaster management | `disaster-management` | No activated subcategory in E1 |
| 12 | Community | Performance | Community value | `community` | — |

### 2.2 Observations

| Observation | Label |
| --- | --- |
| The `aboutUrl` links in `categories-config.ts` point to the wrong wiki headings. E.g. PlanningConservation → `#5-construction`, EnergyPerformance → `#8-team`, TypologySize → `#3-typology`. The category mapping between code and manual has drifted. | [S] [CORE] |
| The category assignments of the fields are not reliable. E.g. `context_street_width` → EnergyPerformance, `sust_dec` → WaterGreenInfrastructure, `is_domestic` → EnergyPerformance. | [S] [CORE] |
| Remnants specific to England: `current_landuse_group` (NLUD Groups), `uprns`, `ref_toid`, `sust_aggregate_estimate_epc` (EPC), `sust_dec` (DEC), `sust_breeam_rating`, `typology_style_period` (Tudor, Georgian, Victorian, …), `planning_list_grade`, `planning_in_apa`, `planning_glher_url`. | [S] field definitions; [D] their classification as Tier 2 |
| According to E3, Tier 1 land use has "around 10 classes". Core's map legend shows 13 classes (`current_landuse_order`). It is unclear which is the full list, the manual or the code. | [S] [E3], [CORE]; [?] |
| **Proposal:** The category is not part of the field identity; it is kept in the registry as a UI grouping. The reference list is **the 12 categories of E1**. The code enum is noted only for mapping to the current colouring-core UI. | [P] |

---

## 3. Tier 1 / Tier 2 assessment by category

### 3.0 Common rules for all fields

| Rule | Label |
| --- | --- |
| **Null always means "unknown".** `0`, `""` or an invented class is never used in place of "unknown". `0` means a real zero only (e.g. `size_storeys_basement = 0` means "has no basement"). In boolean fields, `false` is a real value. | [P]; consistent with AGENTS.md |
| **For every Tier 1 field, `source_type` is declared at collection level.** The values are short codes of core's `commonSourceTypes` list. If the source varies from row to row, a `<field>_source_type` column is added. Basis: E1 "Data on type of source type, source link/s and number of verifications are also collected for every class." | [S] [E1], [CORE]; [P] its form in the delivery |
| **For every Tier 1 field, `method` is declared:** `measured` / `recorded` / `inferred` / `modelled` / `crowdsourced`. INSPIRE and CityGML have `HeightStatusValue` = `measured` / `estimated` for height; this proposal generalises it. Measured and modelled values are not mixed in the same field. | [S] [INSPIRE], [CITYGML]; [P] |
| **Values are stored as short, stable codes.** The English texts in colouring-core remain as labels in the code list. | [P] |
| Core's "verification count" is a platform concept specific to crowdsourcing. It is not a Tier 1 column in a pipeline delivery. | [D]; [?] |

### 3.1 Location

| Field | Core meaning [S] | Type / unit | Global? | INSPIRE / CityGML | Decision | Rationale |
| --- | --- | --- | --- | --- | --- | --- |
| `building_id` | E1 "Building footprint ID" | string | Yes | INSPIRE `inspireId` "identifier of the spatial object, not … of the real-world phenomenon" [S] | **v0-core** | The key of the contract. The rule for stability across versions must be set in v0 [P] |
| `geometry` | footprint | (Multi)Polygon | Yes | INSPIRE `HorizontalGeometryReferenceValue` (footprint or roof outline) [S] | **v0-core** | Whether it is a footprint or a roof outline must be declared in the metadata [P][?] |
| `location_street`, `location_number`, `location_town`, `location_postcode` | E1 Addresses | string | Format varies by country | INSPIRE Addresses is a separate theme | v1-candidate | Present in E1. The values are free text; for display on the card, not for comparison [D] |
| `ref_osm_id` | E1 "OpenStreeMap ID" | string | Yes | INSPIRE `externalReference` [S] | v1-candidate | A global external reference [D] |
| `location_latitude/longitude` | E1 "Centroid coordinates" | number | Yes | — | Not stored | Derived from the geometry; there should not be a second source of truth [P] |
| `uprns`, `ref_toid`, ALKIS `gml_id` | National identifiers | string | No | `externalReference` | **tier2** | Tied to national registration systems [D] |

### 3.2 Land Use & Ownership

| Field | Core meaning [S] | Type | Code list | INSPIRE / CityGML / Overture | Decision | Rationale |
| --- | --- | --- | --- | --- | --- | --- |
| `current_landuse_order` | "This land use is shown on the map as" (NLUD Order, derived automatically from the groups) | enum | 13 classes (core legend) | INSPIRE `currentUse` (`residential`, `agriculture`, `industrial`, `commerceAndServices`, `ancillary`; extensibility "narrower") [S]; CityGML distinction between `usage` (actual) and `function` (intended) [S]; Overture `subtype` [S] | **v0-core** | Core's map theme, E3's Tier 1 example [S]. The mapping to INSPIRE is lossy: core has no `ancillary` [?] |
| `is_domestic` | E1 "Residential/Non-residential or Mixed Use" (general land use) | enum (Yes, No, Mixed) | 3 classes | INSPIRE `residential` and its sub-branches | v1-candidate | Coarse, but globally the easiest class to populate. Core derives it [S]. Whether to include it in v0 is open [?] |
| `current_landuse_group` | NLUD Groups, multi-valued | enum[] | NLUD | — | **tier2** (GB) | British classification [S] |
| `typology_original_use` | The use for which the building was first built | enum | `current_landuse_order` list [D] | CityGML `function`, partly | v1-candidate | Valuable for dynamics, but rarely recorded |
| `community_public_ownership` | Type of ownership | enum (9 classes) | core | — | open-question | Present in E1, but ownership records differ widely between countries and can be sensitive [?] |
| National function codes (`de_gebaeudefunktion`, …) | — | code | national | CityGML `function` | **tier2** | Crosswalk source for `current_landuse_order` |

### 3.3 Typology

| Field | Core meaning [S] | Type | Code list | Reference models | Decision | Rationale |
| --- | --- | --- | --- | --- | --- | --- |
| `building_attachment_form` | E1 "Adjacency/position" | enum | Detached, Semi-Detached, End-Terrace, Mid-Terrace | No direct counterpart in INSPIRE/CityGML [D] | v1-candidate | A global concept and an input to typology. Can be derived from the geometry [D] |
| `typology_classification` | E1 "Base type"; E3 "Basic typology … approximate height and density" | enum | 9 classes (Space Matrix) | — | v1-candidate (derived) | E3 gives it as an example of common naming [S]. Derived from storey count and attachment [D] |
| `construction_roof_shape` | Roof shape ("Roof type" under Typology in E1) | enum | 10 classes, referenced to GEM | INSPIRE `roofType` (14 suggested values) [S]; CityGML `roofType` (CodeList) [S]; Overture `roof_shape` [S] | v1-candidate | Present in all three reference models; one of the best supported concepts. Category: E1 Typology [S]; core Construction |
| `typology_style_period` | Historical period | enum | British periods (Tudor, …, Victorian) | — | **tier2** | Period names are specific to a country [S] |
| `typology_dynamic_classification` | E1 "Dynamic tissue classification" | enum | 3 classes | — | open-question | A concept at block or tissue level; unclear whether it suits a building contract [?] |
| National housing typologies (TABULA etc.) | E1 "Local typology" | code | national | — | **tier2** | E1 explicitly calls this "local" [S] |

### 3.4 Age & History

| Field | Core meaning [S] | Type | INSPIRE / CityGML | Decision | Rationale |
| --- | --- | --- | --- | --- | --- |
| `date_year` | "Year construction started (best estimate)" | integer (year) | INSPIRE `dateOfConstruction.beginning` [S]; no direct counterpart in CityGML [D] | **v0-core** | Core's main age field. E3: age data "allow[s] buildings from any architectural period from any country to be compared" [S] |
| `date_year_completed` | "Year construction completed if known" | integer | INSPIRE `dateOfConstruction.end` [S]; CityGML `dateOfConstruction` (completed) [S] | **v0-core** [P] | The natural field of CityGML-based and register-based sources. If it is missing in v0, producers will write the completion year into `date_year` and the meaning breaks [P] |
| `date_lower`, `date_upper` | E1 "Earliest and latest construction dates". In core, the title of `date_lower` is mistakenly the same as that of `date_year` | integer | INSPIRE `DateOfEvent` interval example ("between 1800 and 1900") [S] | v1-candidate | Expresses uncertainty. Should be reserved [P] |
| Year with unspecified event ("a single known year, unclear which stage") | — | — | INSPIRE `anyPoint` [S] | open-question | No counterpart in core. Should it be written to `date_year`, or does it need a separate declaration? [?] |
| `date_year_inferred` (+ lower/upper) | Automatic inference | integer | — | **`method = inferred` instead of a separate field** [P] | Core keeps the inference in a separate field [S]. In a delivery, the method is in the metadata, so no separate field is needed. An open question because it deviates from core [?] |
| `age_extension_date` | "Date of significant extensions" | integer | CityGML `constructionEvent` [S] | v1-candidate | Needed for dynamics |
| `age_retrofit_date` | "Date of last significant retrofit" | integer | INSPIRE `dateOfRenovation` "Date of last major renovation" [S]; CityGML `constructionEvent` [S] | v1-candidate, **reserve early** | E1 ties the retrofit date to Age [S]. Core has a duplicate named `sust_retrofit_date` [S]; Tier 1 should use one name [P] |
| `facade_year`, `age_cladding_date` | Date of facade and cladding | integer | — | v1+ / open | Present in E1 [S]; rare in pipeline sources |
| `survival_status` | Survival according to the historical map (4 classes) | enum | — | v1+ | A method specific to historical map comparison [S] |
| Lifecycle status (demolished, under construction, …) | No clean counterpart in core | enum | INSPIRE and CityGML `conditionOfConstruction`: `declined`, `demolished`, `functional`, `projected`, `ruin`, `underConstruction` [S] | open-question, **reserve early as a rule** | No core name. Should an INSPIRE/CityGML name be adopted? [?] |

### 3.5 Size

| Field | Core meaning [S] | Type / unit | INSPIRE / CityGML / Overture | Decision | Rationale |
| --- | --- | --- | --- | --- | --- |
| `size_height_apex` | "Height to apex (m)" | number, m | INSPIRE `HeightAboveGround` (`value` m; `lowReference`/`heightReference`; `status`) [S]; CityGML `Height` (the same) [S]; Overture `height` "lowest to highest point" [S] | **v0-core** | Present in all three models. **The references must be mandatory metadata** [P]. Whether apex is `highestPoint` or `highestRoofEdge` is open [?] |
| `size_height_eaves` | "Height to eaves (m)" | number, m | INSPIRE references `generalEave` / `lowestEave` / `highestEave` [S] | v1-candidate | Clear concept, rare data |
| `size_storeys_core` | "Core number of floors"; E1 "Storeys-Core number" | integer | INSPIRE `numberOfFloorsAboveGround` [S]; CityGML `storeysAboveGround` [S]; Overture `num_floors` [S] | **v0-core** | Core keeps the attic storey separate (`size_storeys_attic`); "core" therefore means excluding attic and basement [D]. The mapping to the reference models may be lossy for this reason [?] |
| `size_storeys_basement` | "Number of floors beneath ground level" | integer | INSPIRE `numberOfFloorsBelowGround` [S]; CityGML `storeysBelowGround` [S]; Overture `num_floors_underground` [S] | v1-candidate | Well defined; `0` is a real value |
| `size_storeys_attic` | "Number of floors within roof space" | integer | — | v1-candidate | Completes the definition of `size_storeys_core` |
| `size_floor_area_ground` | "Ground floor area (m²)" | number, m² | INSPIRE `officialArea` (CLGE references: `externalArea`, `internalArea`, …) [S] | v1-candidate | Can be calculated from the footprint; it must be stated that it was calculated |
| `size_floor_area_total` | "Total floor area (m²)" | number, m² | INSPIRE CLGE area reference [S] | v1-candidate + **mandatory area reference** | Gross or net is not defined; large differences between countries [?] |
| `size_width_frontage` | "Frontage width (m)" | number, m | — | v1+ | Requires the relation to the street |
| National area standards (BGF/NGF, DIN 277) | — | number | — | **tier2** | National definitions |

### 3.6 Construction

| Field | Core meaning [S] | Code list | Reference models | Decision | Rationale |
| --- | --- | --- | --- | --- | --- |
| `construction_core_material` | "main structural material" | 8 classes (Wood, Stone, Brick, Steel, Reinforced Concrete, Other Metal, Other Natural, Other Man-Made) | INSPIRE `materialOfStructure` (similar to EMS-98/GEM, about 15 suggested values) [S]; E3 gives GEM as an example [S] | v1-candidate | The concept is global and important for earthquakes and energy; in most places the data comes from crowdsourcing or a model [D] |
| `construction_structural_system` | 3 classes (masonry, frame, other) | core | E3 "GEM … construction system taxonomy" [S] | v1+ | Coarse class list |
| `construction_external_wall` | 13 classes | core | INSPIRE `materialOfFacade` (12 suggested values) [S]; Overture `facade_material` [S] | optional-profile (materials) | Valuable for energy and retrofit; source licences are problematic (ISBE) |
| `construction_roof_covering` | 8 classes | core | INSPIRE `materialOfRoof` [S]; Overture `roof_material` [S] | optional-profile (materials) | Same rationale |
| `construction_foundation`, `construction_secondary_materials`, window frames | — | core | — | v1+ / tier2 | Rare in pipeline sources |
| National material and roof codes (AdV, ISBE) | — | national | — | **tier2** | Crosswalk source |

### 3.7 Street Context

| Field | Core meaning [S] | Decision | Rationale |
| --- | --- | --- | --- |
| `size_plot_area_total` | "Total area of plot (m²)"; E1 places it in Street Context | v1-candidate (parcel profile) | Depends on the cadastre; the parcel could be a separate collection [?] |
| `size_far_ratio` | Titled "FAR ratio (percentage of plot covered by building)" | open-question | The title defines the site coverage ratio, not FAR (floor area ratio) [S]. Two different concepts are mixed; this must be clarified before it enters Tier 1 [?] |
| `context_street_width`, `context_walkability_index`, distances to trees and green space | Calculated indicators | optional-profile (context) | The values depend on the method; a method declaration is essential for comparison [D] |
| `energy_green_roof` | "green walls/green roof" (under Street Context in E1) | v1-candidate | Boolean and global; can be detected from imagery [D] |

### 3.8 Team

| Field | Decision | Rationale |
| --- | --- | --- |
| `designers`, `builder`, `developer_type`, `designer_awards`, … | **deferred** (no place in the Tier 1 skeleton) | Names of people; personal data and licence risk. E3 says that personal data standards vary by country [S]. Not suitable for a pipeline delivery [P] |

### 3.9 Planning Controls

| Field | Core meaning [S] | Decision | Rationale |
| --- | --- | --- | --- |
| `planning_world_heritage_site` | "part of a World Heritage Site?" | v1-candidate | UNESCO is a global list [D] |
| `planning_listed` | "Is this a listed building?"; E1 asks this in general terms: "On a protected building list?" | v1-candidate (boolean, in the general sense) | **Name from core, meaning from E1's general wording** [D]. The protection grade and list identifier remain Tier 2. Note: an earlier answer classed this field as Tier 2; this is corrected because the boolean concept is global |
| `planning_in_conservation_area` | E1 "In a protected area?" | v1-candidate (boolean) | Same rationale [D] |
| `planning_demolition_proposed` | E1 "planned for demolition?" | v1+ | Linked to dynamics; the source is usually planning portals |
| `planning_list_grade`, `planning_in_apa`, `planning_local_list`, national statuses | — | **tier2** | National law [S] |

### 3.10 Energy Performance

| Field | Core meaning [S] | Reference models | Decision | Rationale |
| --- | --- | --- | --- | --- |
| `sust_aggregate_estimate_epc` | "Residential Building Energy Rating", A–G | INSPIRE `energyPerformance` (A–G, `dateOfAssessment`) [S] | **Name tier2 (GB); concept optional-profile** | The letters are the same, but the scales are national and not comparable (each country has different class limits) [D]. Tier 1 only reserves the concept: class, **scheme**, assessment date and method [P] |
| `sust_dec`, `sust_breeam_rating` | GB / commercial schemes | — | **tier2** | National or commercial schemes [S] |
| Energy demand or consumption (kWh/m²a) | Not in core | Not in INSPIRE [D] | optional-profile, **reserve early** | `method = measured` / `modelled`, reference area method and scenario are mandatory [P] |
| `energy_solar` | "Does the building have solar panels?" | The INSPIRE `HeatingSourceValue` list has `solarHeating`, but that is a different concept [S] | v1-candidate | Boolean, global, can be detected from imagery |
| `age_retrofit_date` | (§3.4) | INSPIRE `dateOfRenovation` [S] | v1-candidate | One name; E1 "link to 'Age' only" [S] |
| Insulation / envelope improvement indicators | **No field in core** | Not in INSPIRE [D] | open-question | Must not be invented. Either proposed to CCRP later, or kept as Tier 2 / a profile for now [?] |
| `sust_life_expectancy` | "Expected lifespan for typology" | — | v1+ | Present in E1; a value at typology level |
| Heating source | Not in core | INSPIRE `heatingSource` [S] | open-question | Candidate for the energy profile [?] |

### 3.11 Resilience

| Field | Decision | Rationale |
| --- | --- | --- |
| `disaster_*` | **deferred** | No activated subcategory in E1 [S]. The fields in core are a tool for collecting live events, not part of a building delivery [D] |

### 3.12 Community

| Field | Decision | Rationale |
| --- | --- | --- |
| `community_*`, `likes_total` | **deferred** (outside the contract) | User opinions; collected on the platform, not delivered by a pipeline [D] |
| `community_activities` (community use) | open-question | Present in E1; the source is local in most places |

### 3.13 Dynamics, retrofit and energy concepts: assessment for early reservation

| Concept | Core | INSPIRE | CityGML | Proposal | Reserve early? |
| --- | --- | --- | --- | --- | --- |
| Start and completion of construction | `date_year`, `date_year_completed` [S] | `DateOfEvent` beginning/end/anyPoint [S] | `dateOfConstruction` = completion [S] | Both in v0 | **Yes** [P] |
| Age uncertainty | `date_lower`, `date_upper` [S] | interval examples [S] | — | v1 | **Yes**: the names should be reserved now [P] |
| Retrofit date | `age_retrofit_date` and `sust_retrofit_date` (duplicate) [S] | `dateOfRenovation` [S] | `constructionEvent` [S] | v1, single name `age_retrofit_date` | **Yes** [P] |
| Extension date | `age_extension_date`, `extension_year` (duplicate) [S] | — | `constructionEvent` [S] | v1, single name `age_extension_date` | No |
| Survival and demolition | `survival_status`, `planning_demolition_proposed` [S] | `conditionOfConstruction`, `dateOfDemolition` [S] | the same [S] | Rule in v0: a demolished building is not deleted but flagged, and its `building_id` is kept. Field in v1 | **Yes**, as a rule [P] |
| Insulation / envelope improvement | none | none | none | Not invented; open-question | No [?] |
| Energy class | EPC/DEC (GB) [S] | `energyPerformance` A–G [S] | — | optional-profile; scheme declaration mandatory | **Yes**, as concept and metadata [P] |
| Energy method (measured / modelled) | none | similar to `HeightStatusValue`, which is for height only [S] | the same | General `method` metadata | **Yes** [P] |
| Material and roof shape | core class lists [S] | `materialOf*`, `roofType` [S] | `roofType` [S] | v1 | No |
| Community and planning flags | core [S] | — | — | Planning: v1 boolean. Community: outside the contract | No |

---

## 4. Proposed Tier 1 skeleton

**GeoParquet:** "required column" = the column is present in every delivery; if the value is unknown it is a typed null. "optional column" = if present, it follows the meaning in the registry.
**PMTiles:** "required if theme available" = if the theme that reads the field is declared `available` in the delivery, the tile property is mandatory. This is the Colouring cross-check in Portolan P4, not a new tile rule.

### 4.1 Fields

| id | Category (E1) | Status | Type | Unit | Short meaning | Why it is here | Source basis | Frontend | GeoParquet | PMTiles |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `building_id` | Location | v0-core | string | — | Stable building identifier | Key | E1 footprint ID; INSPIRE `inspireId` | card, selection | required column | **always required** |
| `geometry` | Location | v0-core | (Multi)Polygon | CRS | Footprint | Map | Core, INSPIRE | map | required column | always required (Portolan) |
| `current_landuse_order` | Land Use | v0-core | enum (13) | — | Dominant actual use | Core map theme; E3 Tier 1 example | CORE, E3; map: INSPIRE `currentUse`, CityGML `usage`, OVT `subtype` | theme, filter, card | required column | required if theme available |
| `date_year` | Age & History | v0-core | integer | year | Start of construction (best estimate) | Core's main age field | CORE; map: INSPIRE `beginning` | theme, filter, card | required column | required if theme available |
| `date_year_completed` | Age & History | v0-core | integer | year | Completion of construction | Fits CityGML and register sources | CORE; map: CityGML `dateOfConstruction`, INSPIRE `end` | theme, card | required column | required if theme available |
| `size_height_apex` | Size | v0-core | number | m | Height from ground to roof apex | 3D and height theme | CORE; map: INSPIRE/CityGML `Height`, OVT `height` | theme, 3d, card | required column | required if theme or 3D available |
| `size_storeys_core` | Size | v0-core | integer | storeys | Number of main storeys (excluding attic and basement) | Universal, input to typology | CORE; map: `numberOfFloorsAboveGround`, `storeysAboveGround`, `num_floors` | theme, filter, card | required column | required if theme available |
| `date_lower` / `date_upper` | Age & History | v1-candidate | integer | year | Range of the start year | Uncertainty | CORE, E1; INSPIRE interval | card | optional column | never required |
| `age_retrofit_date` | Age & History | v1-candidate | integer | year | Last major retrofit | Dynamics and energy | CORE, E1; INSPIRE `dateOfRenovation` | theme, card | optional column | required if theme available |
| `age_extension_date` | Age & History | v1-candidate | integer | year | Date of significant extension | Dynamics | CORE, E1; CityGML `constructionEvent` | card | optional column | never required |
| `survival_status` | Age & History | v1-candidate | enum (4) | — | Survival according to the historical map | Dynamics | CORE, E1 | theme, card | optional column | required if theme available |
| *(lifecycle status, name open)* | Age & History | open-question | enum (6) | — | functional / demolished / … | Tracking across versions | INSPIRE/CityGML `conditionOfConstruction` | filter, card | — | — |
| `is_domestic` | Land Use | v1-candidate | enum (3) | — | Residential / not / mixed | E1 general land use | CORE, E1 | filter, card | optional column | required if theme available |
| `typology_original_use` | Land Use | v1-candidate | enum | — | First use | Dynamics | CORE, E1 | card | optional column | never required |
| `building_attachment_form` | Typology | v1-candidate | enum (4) | — | Form of attachment | Typology input | CORE, E1 | theme, card | optional column | required if theme available |
| `typology_classification` | Typology | v1-candidate | enum (9) | — | Basic typology (Space Matrix) | E3 example of common naming | CORE, E3 | theme | optional column | required if theme available |
| `construction_roof_shape` | Typology / Construction | v1-candidate | enum (10) | — | Roof shape | Supported in all three models | CORE (GEM); map: INSPIRE/CityGML `roofType`, OVT `roof_shape` | theme, card | optional column | required if theme available |
| `size_height_eaves` | Size | v1-candidate | number | m | Eaves height | 3D detail | CORE; INSPIRE eave references | 3d, card | optional column | never required |
| `size_storeys_basement` | Size | v1-candidate | integer | storeys | Number of storeys below ground | Complementary | CORE; INSPIRE, CityGML, OVT | card | optional column | never required |
| `size_storeys_attic` | Size | v1-candidate | integer | storeys | Number of attic storeys | Completes the definition of `size_storeys_core` | CORE | card | optional column | never required |
| `size_floor_area_ground` | Size | v1-candidate | number | m² | Ground floor area | Density and energy | CORE; INSPIRE CLGE | card | optional column | never required |
| `size_floor_area_total` | Size | v1-candidate | number | m² | Total floor area (**reference mandatory**) | Energy intensity | CORE; INSPIRE CLGE | card, filter | optional column | never required |
| `construction_core_material` | Construction | v1-candidate | enum (8) | — | Main structural material | Earthquakes and energy | CORE; E3 GEM; INSPIRE `materialOfStructure` | theme, card | optional column | required if theme available |
| `energy_solar` | Energy | v1-candidate | boolean | — | Has solar panels | Global, detectable | CORE | theme, filter | optional column | required if theme available |
| `energy_green_roof` | Street Context | v1-candidate | boolean | — | Green roof or wall | Global | CORE, E1 | theme, filter | optional column | required if theme available |
| `planning_world_heritage_site` | Planning | v1-candidate | boolean | — | In a UNESCO site | Global | CORE, E1 | filter, card | optional column | never required |
| `planning_listed` | Planning | v1-candidate | boolean | — | On a protection list (general sense) | E1 general wording | CORE name, E1 meaning | theme, filter | optional column | required if theme available |
| `planning_in_conservation_area` | Planning | v1-candidate | boolean | — | In a protected area | E1 general wording | CORE name, E1 meaning | filter, card | optional column | never required |
| `location_street`, `location_number`, `location_town`, `location_postcode` | Location | v1-candidate | string | — | Address | Display on the card | CORE, E1 | card | optional column | never required |
| `ref_osm_id` | Location | v1-candidate | string | — | OSM identifier | Global external reference | CORE, E1; INSPIRE `externalReference` | detail-only | optional column | never required |
| `size_plot_area_total` | Street Context | optional-profile (parcel) | number | m² | Plot area | Depends on the cadastre | CORE, E1 | card | optional column | never required |
| Energy class and scheme | Energy | optional-profile (energy) | enum + scheme | — | National certificate class | Scales are not comparable | INSPIRE `energyPerformance`; CORE EPC (GB) | theme (local) | optional column | required if theme available |
| Energy demand or consumption | Energy | optional-profile (energy) | number | kWh/m²a | Measured or modelled | Method mandatory | — | theme, card | optional column | required if theme available |
| `construction_external_wall`, `construction_roof_covering` | Construction | optional-profile (materials) | enum | — | Facade and roof material | Energy and retrofit | CORE; INSPIRE `materialOf*` | theme, card | optional column | required if theme available |
| `size_far_ratio` | Street Context | open-question | number | — | FAR or site coverage ratio? | Contradictory definition | CORE | — | — | — |

### 4.2 Mandatory collection metadata per Tier 1 field

The place of this metadata is the `colouring:` fields in Portolan P1. The place does not change; only the content is a proposal.

| Metadata | Which fields | Values | Label |
| --- | --- | --- | --- |
| `source_type` | All | Short codes of core's `commonSourceTypes` list | [S] source; [P] codes |
| `method` | All | `measured`, `recorded`, `inferred`, `modelled`, `crowdsourced` | [P]; [S] INSPIRE `HeightStatusValue` |
| `low_reference`, `high_reference` | `size_height_*` | INSPIRE `ElevationReferenceValue` codes (e.g. `lowestGroundPoint`, `highestRoofEdge`, `highestPoint`, `generalEave`) | [S] [INSPIRE]; [P] being mandatory |
| `area_reference` | `size_floor_area_*` | INSPIRE CLGE references (`externalArea`, `internalArea`, …) or a national standard | [S]; [P] |
| `geometry_reference` | `geometry` | INSPIRE `HorizontalGeometryReferenceValue` (footprint or roof outline) | [S]; [?] |
| `scheme`, `assessment_date` | Energy class | Scheme identifier; assessment year | [S] INSPIRE `dateOfAssessment`; [P] |
| `coverage` | All | Calculated by the tool | Same as draft §2 |

---

## 5. Tier 2 policy

| Topic | Rule | Label |
| --- | --- | --- |
| **Name** | National fields take the form `<iso2>_<name>` (`de_gebaeudefunktion`, `gb_planning_list_grade`). Global sources take the form `<source>_<name>` (`osm_building`, `overture_subtype`). Two-letter country prefixes and registered source prefixes are forbidden for Tier 1. A Tier 1 name can never be used with a different meaning. | [P]; E3 "Tier 2 … specific to individual national platforms" [S] |
| **Mandatory declaration** | Every Tier 2 field in the delivery is declared in `colouring:attributes` with `tier: 2`, label, type, unit and (if categorical) code list. A raw code without a code list does not enter the delivery. | [P] |
| **When to crosswalk to Tier 1** | If a Tier 1 field exists for the same concept and there is a written rule for every source code. `crosswalk_from` and `lossy` are declared. One-to-many and ambiguous codes are not guessed; they stay `Unclassified` or null. The country repository does the crosswalk. | [P]; earlier tier decision note, K4 |
| **When it stays local only** | (a) If there is no counterpart in Tier 1. (b) If the concept is national by definition: legal status, cadastral identifier, national area standard, national period names. (c) If the mapping is ambiguous; it stays local until a mapping decision is made. | [D] |
| **When it is shown on the card** | If declared, in a generic row as a "local detail". If a Tier 1 value was derived from a Tier 2 field, both are shown side by side (crosswalk transparency). | [P] |
| **When it becomes a local theme** | If the delivery brings its own Portolan style (P5) and legend metadata. The theme is marked "local, not comparable", does not use the shared Tier 1 palettes, and does not replace any Tier 1 theme. | [P] |
| **Never part of the generic contract** | Personal data; licence-restricted fields; fields whose meaning changes from delivery to delivery; anything that needs special code in the plugin. In addition, no Tier 1 theme can include a Tier 2 field in its `requires` list. | [P]; AGENTS.md |
| **Promotion to Tier 1** | All of these conditions are needed: (1) at least two independent countries or sources deliver the same concept with mappable classes; (2) it has a name in colouring-core or was proposed upstream to CCRP; (3) meaning, unit, null semantics and references are written down; (4) it enters the registry by PR, with an increased contract version. | [P]; E3 Tier 1 naming is in core [S] |

**Tier 2 families left flexible to the country** [D][P]:

- National function and use codes
- Cadastral and national building identifiers
- National age classes and period names
- National roof, material and attachment codes
- Legal protection statuses and grades
- National energy certificates and models
- National area standards
- Local housing typologies
- Land use and parcel details

---

## 6. v0 nucleus, v1 extension, deferred fields

### 6.1 Answers to the strategic questions

| Question | Answer | Label |
| --- | --- | --- |
| Is there a Tier 1 in all 12 categories? | **No.** There is a v0 nucleus and a candidate list per category. | [S] [E3], [CORE]; [D] |
| Categories mature for Tier 1 now | Location (identity), Land Use, Age & History (construction years), Size (height, storeys) | [P] |
| Deliberately sparse or deferred | Street Context (profile), Team, Resilience, Community; Energy only as a concept reservation | [P] |
| Concepts to reserve early | `building_id` stability and flagging instead of deleting demolished buildings; date event semantics (start / completion / interval); height references; `source_type` + `method`; energy scheme and method; a single retrofit name (`age_retrofit_date`) | [P] |

### 6.2 v0 minimum Tier 1

| Field | Status |
| --- | --- |
| `building_id`, `geometry` | v0-core |
| `current_landuse_order` | v0-core |
| `date_year`, `date_year_completed` | v0-core (both are columns; the producer fills the one that matches the source's event and does not copy) |
| `size_height_apex` | v0-core (references are mandatory metadata) |
| `size_storeys_core` | v0-core |
| Rules introduced in v0 | `source_type` + `method` declaration; `building_id` stability; demolished buildings are not deleted |

### 6.3 v1 extension candidates

- **Age:** `date_lower`, `date_upper`, `age_retrofit_date`, `age_extension_date`, `survival_status`, lifecycle status (name open)
- **Land Use:** `is_domestic`, `typology_original_use`
- **Typology:** `building_attachment_form`, `typology_classification`, `construction_roof_shape`
- **Size:** `size_height_eaves`, `size_storeys_basement`, `size_storeys_attic`, `size_floor_area_ground`, `size_floor_area_total`
- **Construction:** `construction_core_material`
- **Energy / Street Context:** `energy_solar`, `energy_green_roof`
- **Planning:** `planning_world_heritage_site`, `planning_listed`, `planning_in_conservation_area`
- **Location:** address fields, `ref_osm_id`

### 6.4 Optional profiles

| Profile | Content |
| --- | --- |
| Energy | Certificate class + scheme; measured or modelled demand |
| Materials | Facade material, roof covering |
| Parcel and context | Plot area, street and green space indicators |

### 6.5 Deferred or outside the contract

- Team
- Community opinions
- Resilience / disaster
- `typology_style_period` (Tier 2)
- `date_year_inferred` as a separate field (covered by the method metadata)
- `size_far_ratio` (until its definition is clear)
- Insulation indicators (no source)

---

## 7. Open decision questions

| # | Question |
| --- | --- |
| Q1 | Where should a construction year with an unspecified event (INSPIRE `anyPoint`) be written: to `date_year` or to a separate declaration? Should the age theme combine `date_year` and `date_year_completed`? |
| Q2 | The Tier 1 land use list: the 13 classes in the core legend, or the "around 10" in E3? Should a counterpart of INSPIRE `ancillary` (ancillary buildings) be added? |
| Q3 | Is the high reference for `size_height_apex` `highestPoint` or `highestRoofEdge`? Can both count as "apex"? |
| Q4 | Should `size_storeys_core` be fixed as "excluding attic and basement"? Should the mapping to the "above ground" counts of the reference models be treated as lossy? |
| Q5 | Core has no name for lifecycle status. Should the INSPIRE/CityGML `conditionOfConstruction` code list be adopted as a new Tier 1 field, or first be proposed to CCRP? |
| Q6 | Should `planning_listed` and `planning_in_conservation_area` be accepted as Tier 1 booleans in E1's general sense? |
| Q7 | Should the energy class be reserved as a concept in Tier 1 (scheme mandatory), or left entirely to a profile and Tier 2? |
| Q8 | Should `date_year_inferred` be expressed as `method = inferred` instead of a separate field? This would be a deliberate deviation from core. |
| Q9 | `size_far_ratio`: the core title describes the site coverage ratio. Should Tier 1 have FAR, the site coverage ratio, or both separately? |
| Q10 | Should the reference category list be the 12 categories of E1? How is it mapped to the core UI (Form & Size merged, Street Context split in two, no Team)? |
| Q11 | Should an insulation and envelope improvement indicator be proposed upstream to CCRP as a new Tier 1 candidate? |

---

## Sources

- **[E1]** CCRP Open Manual, *E1. Data*: <https://github.com/colouring-cities/manual/wiki/E1.--DATA> (read in 2026-10)
- **[E3]** CCRP Open Manual, *E3. Data Standards*: <https://github.com/colouring-cities/manual/wiki/E3.-DATA-STANDARDS> (read in 2026-10)
- **[WEB]** <https://colouringcities.org/> (read in 2026-10)
- **[CORE]** colouring-core, commit `c7305f83`, local copy `geolibre/colouring-core`: `app/src/frontend/config/categories-config.ts`, `data-fields-config.ts`, `category-maps-config.ts`
- **[INSPIRE]** D2.8.III.2 *Data Specification on Buildings – Technical Guidelines* v3.0 (HTML: <https://inspire-mif.github.io/technical-guidelines/data/bu/dataspecification_bu.html>). The core code lists were taken from the INSPIRE Registry (`ConditionOfConstructionValue`, `ElevationReferenceValue`, `CurrentUseValue`, `HeightStatusValue`). The code lists of the extended schema are "informative" in Annex C.2.
- **[CITYGML]** OGC 20-010, *CityGML 3.0 Conceptual Model*: <https://docs.ogc.org/is/20-010/20-010.html>. Tables `AbstractConstruction`, `ConstructionEvent`, `Height`, `AbstractBuilding`. `RoofTypeValue`, `BuildingFunctionValue`, `BuildingUsageValue` and `EventValue` have the «CodeList» stereotype.
- **[OVT]** Overture Maps building schema: <https://docs.overturemaps.org/schema/reference/buildings/building/> (secondary reference; no construction year or energy field)
- An earlier decision note on tiers, kept outside this repository
