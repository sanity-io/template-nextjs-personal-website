import {defineQuery} from 'next-sanity'

import type {AllSanitySchemaTypes, Slug} from '@/sanity.types'

/**
 * Custom GROQ functions for `next-sanity/image`: crop, hotspot, asset URL, LQIP, and dimensions.
 * Functions must be declared at the start of every query that calls them, so prepend this constant.
 * https://www.sanity.io/docs/content-lake/custom-groq-functions
 */
export const imageFunctions = /* groq */ `
  fn image::asset($asset) = $asset-> { url, metadata { lqip, dimensions } };
  fn image::field($image) = $image { crop, hotspot, "asset": image::asset(asset) };
  fn image::richText($blocks) = $blocks[] {
    ...,
    _type == "image" => {
      _key,
      _type,
      alt,
      caption,
      crop,
      hotspot,
      "asset": image::asset(asset)
    },
    _type == "timeline" => {
      ...,
      items[] { ..., milestones[] { ..., "image": image::field(image) } }
    }
  };
`

export const homePageQuery = defineQuery(`
  ${imageFunctions}
  *[_type == "home"][0] {
    _id,
    _type,
    overview,
    showcaseProjects[] {
      _key,
      ...@-> {
        _id,
        _type,
        "coverImage": image::field(coverImage),
        overview,
        "slug": slug.current,
        tags,
        title
      }
    },
    title
  }
`)

export const layoutMetadataQuery = defineQuery(`
  ${imageFunctions}
  {
    "settings": *[_type == "settings"][0] { "ogImage": image::field(ogImage) },
    "home": *[_type == "home"][0] { title, "overview": pt::text(overview) }
  }
`)

export const projectSlugPageQuery = defineQuery(`
  ${imageFunctions}
  *[_type == "project" && slug.current == $slug][0] {
    _id,
    _type,
    client,
    "coverImage": image::field(coverImage),
    "description": image::richText(description),
    duration,
    overview,
    site,
    "slug": slug.current,
    tags,
    title
  }
`)

export const projectSlugPageMetadataQuery = defineQuery(`
  ${imageFunctions}
  *[_type == "project" && slug.current == $slug][0] {
    "coverImage": image::field(coverImage),
    title,
    "overview": pt::text(overview)
  }
`)

export const settingsQuery = defineQuery(`
  ${imageFunctions}
  *[_type == "settings"][0] {
    _id,
    _type,
    footer,
    menuItems[] { _key, ...@-> { _type, "slug": slug.current, title } },
    "ogImage": image::field(ogImage)
  }
`)

export const slugPageQuery = defineQuery(`
  ${imageFunctions}
  *[_type == "page" && slug.current == $slug][0] {
    _id,
    _type,
    "body": image::richText(body),
    overview,
    title,
    "slug": slug.current
  }
`)

export const slugPageMetadataQuery = defineQuery(`
  *[_type == "page" && slug.current == $slug][0] {
    title,
    "overview": pt::text(overview)
  }
`)

/**
 * Cache Components requires `generateStaticParams` to return at least one param; an empty array
 * fails the build (https://nextjs.org/docs/messages/empty-generate-static-params). A type with no
 * documents yet gets a placeholder slug that resolves to the 404 page instead.
 */
export const slugsByTypeQuery = defineQuery(`
  select(
    defined(*[_type == $type && defined(slug.current)][0]) =>
      *[_type == $type && defined(slug.current)] { "slug": slug.current },
    [{ "slug": "__placeholder__" }]
  )
`)

// Infer valid `type` params from all TypeGen schema types that has a top-level `slug` field
export type SlugsByTypeQueryParams = {
  type: AllSanitySchemaTypes extends infer SchemaType
    ? SchemaType extends unknown
      ? 'slug' extends keyof SchemaType
        ? SchemaType extends {_type: infer Type extends string; slug?: Slug}
          ? Type
          : never
        : never
      : never
    : never
}
