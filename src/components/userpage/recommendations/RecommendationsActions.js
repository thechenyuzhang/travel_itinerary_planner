import dispatcher from '../../../utils/Dispatcher'
import ActionTypes from '../../../utils/ActionTypes'

import traverse from 'traverse'
import groupedCategories from '../../../utils/GroupedCategories'

const RecommendationsActions = {
  startLoad (city, date) {
    this.city = city
    this.date = new Date(date).getDay()
    this.getRecommendationsFromFoursquare()
      .then(venues => {
        // this.formatVenues(venues) // For release
        return this.formatVenuesBasic(venues) // For testing
          .then((formattedVenues) => {
            dispatcher.dispatch({
              type: ActionTypes.RECOMMENDATIONS_LOAD,
              value: formattedVenues
            })
          })
      })
      .catch((error) => console.log(error))
  },
  addRecommendation (event) {
    dispatcher.dispatch({
      type: ActionTypes.RECOMMENDATION_ADD,
      value: event
    })
  },
  removeRecommendation (title, fetchedRecommendations) {
    RecommendationsActions.getOneRecommendationFromFoursquare(fetchedRecommendations)
      .then(venues => (
        // RecommendationsActions.formatVenues(venues))) // For release
        RecommendationsActions.formatVenuesBasic(venues)))// For testing
      .then((formattedVenues) => (
        dispatcher.dispatch({
          type: ActionTypes.RECOMMENDATION_REMOVE,
          value: { title, formattedVenues }
        })
      ))
      .catch((error) => console.log(error))
  },

  // ///////////// FOURSQUARE API CALLS ///////////////

  async requestVenues (params) {
    const response = await fetch('/venues?' + new URLSearchParams(params))
    if (!response.ok) throw new Error('Venue suggestions are unavailable')
    return response.json()
  },

  getRecommendationsFromFoursquare () {
    return this.requestVenues({ near: this.city, day: this.date })
  },

  getOneRecommendationFromFoursquare (offset) {
    return this.requestVenues({ near: this.city, day: this.date, limit: 1, offset })
  },

  getVenueDetailsFromFoursquare (id) {
    return this.requestVenues({ id })
  },

  // ///////////// CATEGORIZATION METHODS ///////////////

  /*
    Since venue API only gives lowest level category, and there are way too many
    of those to use comfortably in our preferences sidebar, we need to find the
    2nd level category of each venue.
  */
  getVenueParentCategory (venue) {
    // Get the venues primary category
    const primary = venue.categories.filter(cat => cat.primary)[0]
    return this.searchCategories(primary, { categories: groupedCategories })
  },

  searchCategories (query, data) {
    const path = traverse(data).reduce(function (acc, node) {
      if (this.node === query.name && this.key === 'name') acc.push(this.path)
      return acc
    }, [])
    const pathKeys = path[0]
    return {
      category: data[pathKeys[0]][pathKeys[1]].pluralName,
      subcategory: data[pathKeys[0]][pathKeys[1]][pathKeys[2]][pathKeys[3]].pluralName
    }
  },

  // ///////////// FORMATTING METHODS ///////////////

  // Properly formats venue info and returns it; USES premium API calls
  formatVenues (venues) {
    return new Promise((resolve, reject) => {
      Promise.all(venues.map(venue => this.getVenueDetailsFromFoursquare(venue.id)))
        .then(detailedVenues => {
          const formattedVenues = detailedVenues.map(venue => ({
            title: venue.name || 'Name Not Found',
            address: venue.location.address || 'Address Not Found',
            category: this.getVenueParentCategory(venue),
            price: (venue.price && venue.price.tier) || 0,
            description: venue.description || 'No Description Found',
            opens: (venue.hours && venue.hours.timeframes.filter(frame => frame.includesToday)[0].open[0].renderedTime.split('–')[0]) || '0000',
            closes: (venue.hours && venue.hours.timeframes.filter(frame => frame.includesToday)[0].open[0].renderedTime.split('–')[1]) || '0000',
            image: `${venue.bestPhoto.prefix}/height200$/{venue.bestPhoto.suffix}`,
            pluralName: venue.categories[0].pluralName || 'No Category Found'
          }))
          resolve(formattedVenues)
        })
    })
  },

  // Formats only basic venue info; does NOT use a premium API call
  formatVenuesBasic (venues) {
    const formattedVenues = venues.map(venue => ({
      title: venue.name || 'Name Not Found',
      address: venue.location.address || 'Address Not Found',
      category: { category: 'Events', subcategory: 'Other Events' },
      price: 0,
      description: 'No Description Found',
      opens: '0000',
      closes: '0000',
      image: `${venue.categories[0].icon.prefix}bg_88${venue.categories[0].icon.suffix}`,
      pluralName: venue.categories[0].pluralName || 'No Category Found'
    }))

    return Promise.resolve(formattedVenues)
  }
}

export default RecommendationsActions
