/** OpenAPI 3.0 document for the Express API. Swagger UI is served at /api-docs. */
const openApiDocument = {
  openapi: "3.0.3",
  info: {
    title: "MERN Booking API",
    version: "1.0.0",
    description: "API for user accounts, hotel search and management, bookings, and administration. Authentication uses the httpOnly auth_token cookie set by login/register."
  },
  servers: [
    {
      url: "/api",
      description: "This server"
    }
  ],
  tags: [
    {
      name: "Auth"
    },
    {
      name: "Users"
    },
    {
      name: "Hotels"
    },
    {
      name: "My hotels"
    },
    {
      name: "My bookings"
    },
    {
      name: "Admin"
    }
  ],
  components: {
    securitySchemes: {
      CookieAuth: {
        type: "apiKey",
        in: "cookie",
        name: "auth_token",
        description: "JWT cookie set by POST /auth/login or POST /users/register."
      }
    },
    schemas: {
      Error: {
        type: "object",
        properties: {
          message: {
            type: "string"
          }
        }
      },
      UserInput: {
        type: "object",
        required: [
          "firstName",
          "lastName",
          "email",
          "password"
        ],
        properties: {
          firstName: {
            type: "string"
          },
          lastName: {
            type: "string"
          },
          email: {
            type: "string",
            format: "email"
          },
          password: {
            type: "string",
            minLength: 8,
            format: "password"
          }
        }
      },
      LoginInput: {
        type: "object",
        required: [
          "email",
          "password"
        ],
        properties: {
          email: {
            type: "string",
            format: "email"
          },
          password: {
            type: "string",
            format: "password"
          }
        }
      },
      Hotel: {
        type: "object",
        properties: {
          isPaused: { type: "boolean", description: "Paused listings cannot accept new bookings." },
          inventoryVersion: { type: "integer", description: "Send the current version when updating inventory." },
          roomTypes: { type: "array", items: { type: "object", properties: { id: { type: "string" }, name: { type: "string" }, roomCount: { type: "integer" }, pricePerNight: { type: "number" }, adultCount: { type: "integer" }, childCount: { type: "integer" } } } },
          blockedDates: { type: "array", items: { type: "object", properties: { id: { type: "string" }, checkIn: { type: "string", format: "date" }, checkOut: { type: "string", format: "date" }, roomTypeId: { type: "string" }, note: { type: "string" } } } },
          _id: {
            type: "string"
          },
          userId: {
            type: "string"
          },
          name: {
            type: "string"
          },
          city: {
            type: "string"
          },
          country: {
            type: "string"
          },
          description: {
            type: "string"
          },
          type: {
            type: "string"
          },
          adultCount: {
            type: "integer"
          },
          childCount: {
            type: "integer"
          },
          facilities: {
            type: "array",
            items: {
              type: "string"
            }
          },
          pricePerNight: {
            type: "number"
          },
          starRating: {
            type: "number"
          },
          imageUrls: {
            type: "array",
            items: {
              type: "string",
              format: "uri"
            }
          },
          videoUrls: {
            type: "array",
            items: {
              type: "string",
              format: "uri"
            }
          },
          status: {
            type: "string",
            enum: [
              "pending",
              "approved",
              "rejected"
            ]
          },
          rejectionReason: {
            type: "string"
          },
          lastUpdated: {
            type: "string",
            format: "date-time"
          },
          bookings: {
            type: "array",
            items: {
              $ref: "#/components/schemas/Booking"
            }
          }
        }
      },
      BookingInput: {
        type: "object",
        required: [
          "firstName",
          "lastName",
          "email",
          "adultCount",
          "childCount",
          "checkIn",
          "checkOut",
          "totalCount"
        ],
        properties: {
          roomTypeId: { type: "string", description: "Selected room type. Defaults to standard for legacy listings." },
          firstName: {
            type: "string"
          },
          lastName: {
            type: "string"
          },
          email: {
            type: "string",
            format: "email"
          },
          adultCount: {
            type: "integer",
            minimum: 1
          },
          childCount: {
            type: "integer",
            minimum: 0
          },
          checkIn: {
            type: "string",
            format: "date"
          },
          checkOut: {
            type: "string",
            format: "date"
          },
          totalCount: {
            type: "integer",
            minimum: 1
          }
        }
      },
      Booking: {
        allOf: [
          {
            $ref: "#/components/schemas/BookingInput"
          },
          {
            type: "object",
            properties: {
          roomTypeId: { type: "string" }, roomTypeName: { type: "string" }, nightlyRate: { type: "number" },
          createdAt: { type: "string", format: "date-time" }, expiresAt: { type: "string", format: "date-time" }, expiredAt: { type: "string", format: "date-time" },
              _id: {
                type: "string"
              },
              userId: {
                type: "string"
              },
              status: {
                type: "string",
                enum: [
                  "pending",
                  "approved",
                  "rejected",
                  "cancelled", "expired"
                ]
              },
              payment: {
                type: "object",
                properties: {
                  amount: { type: "integer", description: "Mock payment amount in cents." },
                  currency: { type: "string", enum: ["USD"] },
                  status: { type: "string", enum: ["paid", "refunded"] }
                }
              },
              rejectionReason: {
                type: "string"
              }
            }
          }
        ]
      }
    }
  },
  paths: {
    "/auth/forgot-password": {
      post: {
        tags: ["Auth"], summary: "Request a password reset email",
        requestBody: { required: true, content: { "application/json": { schema: { type: "object", required: ["email"], properties: { email: { type: "string", format: "email" } } } } } },
        responses: {
          "200": { description: "Same generic message for known and unknown emails; reset links expire after 30 minutes." },
          "400": { description: "Invalid email." }, "429": { description: "Too many requests." },
          "503": { description: "Password recovery is not available." }
        }
      }
    },
    "/auth/reset-password": {
      post: {
        tags: ["Auth"], summary: "Use a single-use reset token to change a password and revoke sessions",
        requestBody: { required: true, content: { "application/json": { schema: { type: "object", required: ["token", "newPassword", "confirmPassword"], properties: { token: { type: "string", pattern: "^[a-f0-9]{64}$" }, newPassword: { type: "string", format: "password", minLength: 8 }, confirmPassword: { type: "string", format: "password" } } } } } },
        responses: { "200": { description: "Password reset; sign in again." }, "400": { description: "Invalid/expired/used token or invalid password." }, "429": { description: "Too many attempts." } }
      }
    },
    "/users/me/password": {
      post: {
        tags: ["Users"], summary: "Change the signed-in user's password and revoke all sessions", security: [{ CookieAuth: [] }],
        requestBody: { required: true, content: { "application/json": { schema: { type: "object", required: ["currentPassword", "newPassword", "confirmPassword"], properties: { currentPassword: { type: "string", format: "password" }, newPassword: { type: "string", format: "password", minLength: 8 }, confirmPassword: { type: "string", format: "password" } } } } } },
        responses: { "200": { description: "Password changed; sign in again." }, "400": { description: "Incorrect current password or invalid new password." }, "401": { description: "Sign in required." }, "409": { description: "Account credentials changed concurrently." }, "429": { description: "Too many attempts." } }
      }
    },
    "/auth/login": {
      post: {
        tags: [
          "Auth"
        ],
        summary: "Log in and set the auth cookie",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/LoginInput"
              }
            }
          }
        },
        responses: {
          "200": {
            description: "Authenticated; sets auth_token cookie."
          },
          "400": {
            description: "Invalid input or credentials."
          }
        }
      }
    },
    "/auth/validate-token": {
      get: {
        tags: [
          "Auth"
        ],
        summary: "Validate the current auth cookie",
        security: [
          {
            CookieAuth: []
          }
        ],
        responses: {
          "200": {
            description: "Token is valid."
          },
          "401": {
            description: "Missing or invalid token."
          }
        }
      }
    },
    "/auth/logout": {
      post: {
        tags: [
          "Auth"
        ],
        summary: "Clear the auth cookie",
        security: [
          {
            CookieAuth: []
          }
        ],
        responses: {
          "200": {
            description: "Logged out."
          },
          "401": {
            description: "Unauthorized."
          }
        }
      }
    },
    "/users/register": {
      post: {
        tags: [
          "Users"
        ],
        summary: "Register an account",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/UserInput"
              }
            }
          }
        },
        responses: {
          "200": {
            description: "Account registered; sets auth_token cookie."
          },
          "400": {
            description: "Validation error or email already exists."
          }
        }
      }
    },
    "/users/me/favorites": {
      get: {
        tags: ["Users"], summary: "List the signed-in user's saved hotels, most recently saved first", security: [{ CookieAuth: [] }],
        responses: {
          "200": {
            description: "Private collection. Only approved hotel details are returned; hidden/deleted stays remain removable by ID.",
            content: { "application/json": { schema: { type: "object", properties: {
              hotels: { type: "array", items: { $ref: "#/components/schemas/Hotel" } },
              savedHotelIds: { type: "array", items: { type: "string" } },
              unavailableHotelIds: { type: "array", items: { type: "string" } }
            } } } }
          },
          "401": { description: "Sign in required." }
        }
      }
    },
    "/users/me/favorites/{hotelId}": {
      put: {
        tags: ["Users"], summary: "Save an approved hotel to the signed-in user's favorites (idempotent)", security: [{ CookieAuth: [] }],
        parameters: [{ name: "hotelId", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Hotel saved. Repeated saves do not duplicate or reorder it." }, "400": { description: "Invalid hotel ID." }, "401": { description: "Sign in required." }, "404": { description: "Hotel is missing or not approved." } }
      },
      delete: {
        tags: ["Users"], summary: "Remove a hotel from the signed-in user's favorites (idempotent)", security: [{ CookieAuth: [] }],
        parameters: [{ name: "hotelId", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Removed, even if the listing is hidden, deleted, or no longer saved." }, "400": { description: "Invalid hotel ID." }, "401": { description: "Sign in required." } }
      }
    },
    "/users/me": {
      patch: {
        tags: ["Users"], summary: "Update the signed-in user's profile", security: [{ CookieAuth: [] }],
        requestBody: { required: true, content: { "application/json": { schema: { type: "object", properties: { firstName: { type: "string", maxLength: 100 }, lastName: { type: "string", maxLength: 100 }, email: { type: "string", format: "email" }, currentPassword: { type: "string", format: "password", description: "Required when changing email." } } } } } },
        responses: { "200": { description: "Updated public profile. Email changes renew this session and revoke other sessions." }, "400": { description: "Invalid fields or incorrect current password." }, "401": { description: "Sign in required." }, "409": { description: "Email already in use or credentials changed concurrently." }, "429": { description: "Too many attempts." } }
      },
      get: {
        tags: [
          "Users"
        ],
        summary: "Get the current user",
        security: [
          {
            CookieAuth: []
          }
        ],
        responses: {
          "200": {
            description: "Current user profile."
          },
          "401": {
            description: "Unauthorized."
          }
        }
      }
    },
    "/users/me/avatar": {
      post: {
        tags: [
          "Users"
        ],
        summary: "Upload a profile avatar (JPEG or PNG, max 2 MB)",
        security: [
          {
            CookieAuth: []
          }
        ],
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                required: [
                  "avatar"
                ],
                properties: {
                  avatar: {
                    type: "string",
                    format: "binary"
                  }
                }
              }
            }
          }
        },
        responses: {
          "200": {
            description: "Avatar updated."
          },
          "400": {
            description: "Missing or invalid image."
          },
          "401": {
            description: "Unauthorized."
          }
        }
      },
      delete: {
        tags: [
          "Users"
        ],
        summary: "Remove the current user's avatar",
        security: [
          {
            CookieAuth: []
          }
        ],
        responses: {
          "200": {
            description: "Avatar removed."
          },
          "401": {
            description: "Unauthorized."
          }
        }
      }
    },
    "/hotels": {
      get: {
        tags: [
          "Hotels"
        ],
        summary: "List approved hotels",
        responses: {
          "200": {
            description: "Hotels and total count."
          }
        }
      }
    },
    "/hotels/search": {
      get: {
        tags: [
          "Hotels"
        ],
        summary: "Search approved hotels",
        parameters: [
          {
            name: "destination",
            in: "query",
            schema: {
              type: "string"
            }
          },
          {
            name: "page",
            in: "query",
            schema: {
              type: "integer",
              minimum: 1
            }
          },
          {
            name: "checkIn",
            in: "query",
            schema: {
              type: "string",
              format: "date"
            }
          },
          {
            name: "checkOut",
            in: "query",
            schema: {
              type: "string",
              format: "date"
            }
          },
          {
            name: "adultCount",
            in: "query",
            schema: {
              type: "integer"
            }
          },
          {
            name: "childCount",
            in: "query",
            schema: {
              type: "integer"
            }
          },
          {
            name: "facilities",
            in: "query",
            schema: {
              type: "array",
              items: {
                type: "string"
              }
            },
            style: "form",
            explode: true
          },
          {
            name: "types",
            in: "query",
            schema: {
              type: "array",
              items: {
                type: "string"
              }
            },
            style: "form",
            explode: true
          },
          {
            name: "stars",
            in: "query",
            schema: {
              type: "array",
              items: {
                type: "string"
              }
            },
            style: "form",
            explode: true
          },
          {
            name: "maxPrice",
            in: "query",
            schema: {
              type: "number"
            }
          },
          {
            name: "sortOption",
            in: "query",
            schema: {
              type: "string",
              enum: [
                "starRating",
                "pricePerNightAsc",
                "pricePerNightDesc"
              ]
            }
          }
        ],
        responses: {
          "200": {
            description: "Paged matching hotels."
          }
        }
      }
    },
    "/hotels/{id}": {
      get: {
        tags: [
          "Hotels"
        ],
        summary: "Get a hotel by ID",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: {
              type: "string"
            }
          }
        ],
        responses: {
          "200": {
            description: "Hotel record."
          },
          "404": {
            description: "Hotel not found."
          }
        }
      }
    },
    "/hotels/{hotelId}/bookings": {
      post: {
        tags: [
          "Hotels"
        ],
        summary: "Create a booking for an approved hotel",
        security: [
          {
            CookieAuth: []
          }
        ],
        parameters: [
          {
            name: "hotelId",
            in: "path",
            required: true,
            schema: {
              type: "string"
            }
          }
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                allOf: [
                  { $ref: "#/components/schemas/BookingInput" },
                  {
                    type: "object",
                    required: ["clientSecret", "paymentOutcome"],
                    properties: {
                      clientSecret: { type: "string" },
                      paymentOutcome: { type: "string", enum: ["success", "declined"] }
                    }
                  }
                ]
              }
            }
          }
        },
        responses: {
          "201": {
            description: "Booking created with pending status and a paid mock payment."
          },
          "401": {
            description: "Unauthorized."
          },
          "200": { description: "Booking returned from a retry of the same payment quote." },
          "400": { description: "Invalid booking or payment quote." },
          "402": { description: "Simulated payment declined." },
          "409": { description: "Availability, capacity, or price changed." }
        }
      }
    },
    "/hotels/{hotelId}/availability": {
      get: {
        tags: ["Hotels"],
        summary: "Check rooms available for every night of a stay",
        parameters: [
          { name: "hotelId", in: "path", required: true, schema: { type: "string" } },
          { name: "checkIn", in: "query", required: true, schema: { type: "string", format: "date" } },
          { name: "checkOut", in: "query", required: true, schema: { type: "string", format: "date" } }
        ],
        responses: {
          "200": {
            description: "Rooms available across the whole stay, excluding the checkout night.",
            content: { "application/json": { schema: { type: "object", properties: { roomsAvailable: { type: "integer" } } } } }
          },
          "400": { description: "Invalid hotel ID or date range." },
          "404": { description: "Hotel not found." }
        }
      }
    },
    "/hotels/{hotelId}/bookings/payment-intent": {
      post: {
        tags: ["Hotels"],
        summary: "Quote a mock payment for the selected stay",
        security: [{ CookieAuth: [] }],
        parameters: [{ name: "hotelId", in: "path", required: true, schema: { type: "string" } }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["checkIn", "checkOut"],
                properties: {
                  checkIn: { type: "string", format: "date" },
                  checkOut: { type: "string", format: "date" }
                }
              }
            }
          }
        },
        responses: {
          "200": {
            description: "A 15-minute quote with the total cost in USD. The quote does not reserve a room.",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    paymentIntentId: { type: "string" },
                    clientSecret: { type: "string" },
                    totalCost: { type: "number" },
                    currency: { type: "string", enum: ["USD"] },
                    nights: { type: "integer" }
                  }
                }
              }
            }
          },
          "400": { description: "Invalid hotel ID or date range." },
          "401": { description: "Unauthorized." },
          "409": { description: "The requested stay cannot be quoted." }
        }
      }
    },
    "/my-hotels/bookings": {
      "get": {
        "tags": [
          "My hotels"
        ],
        "summary": "List reservations for hotels owned by the signed-in user",
        "security": [
          {
            "CookieAuth": []
          }
        ],
        "parameters": [
          {
            "name": "status",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "pending",
                "approved",
                "rejected",
                "cancelled", "expired"
              ]
            }
          },
          {
            "name": "hotelId",
            "in": "query",
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Hotel IDs, names, and booking records for owned hotels only."
          },
          "400": {
            "description": "Invalid filter."
          },
          "401": {
            "description": "Sign in required."
          }
        }
      }
    },
    "/my-hotels/{hotelId}/bookings/{bookingId}/approve": {
      "patch": {
        "tags": [
          "My hotels"
        ],
        "summary": "Approve a pending reservation for an owned hotel",
        "security": [
          {
            "CookieAuth": []
          }
        ],
        "parameters": [
          {
            "name": "hotelId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "bookingId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Updated hotel and booking. Rejection refunds mock payment and releases inventory."
          },
          "400": {
            "description": "Invalid ID or rejection reason."
          },
          "401": {
            "description": "Sign in required."
          },
          "404": {
            "description": "Booking not found in an owned hotel."
          },
          "409": {
            "description": "Only pending bookings can be reviewed."
          }
        }
      }
    },
    "/my-hotels/{hotelId}/bookings/{bookingId}/reject": {
      "patch": {
        "tags": [
          "My hotels"
        ],
        "summary": "Reject a pending reservation for an owned hotel",
        "security": [
          {
            "CookieAuth": []
          }
        ],
        "parameters": [
          {
            "name": "hotelId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "bookingId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Updated hotel and booking. Rejection refunds mock payment and releases inventory."
          },
          "400": {
            "description": "Invalid ID or rejection reason."
          },
          "401": {
            "description": "Sign in required."
          },
          "404": {
            "description": "Booking not found in an owned hotel."
          },
          "409": {
            "description": "Only pending bookings can be reviewed."
          }
        },
        "requestBody": {
          "required": false,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "properties": {
                  "reason": {
                    "type": "string",
                    "maxLength": 500
                  }
                }
              }
            }
          }
        }
      }
    },
    "/my-hotels": {
      get: {
        tags: [
          "My hotels"
        ],
        summary: "List hotels owned by the current user",
        security: [
          {
            CookieAuth: []
          }
        ],
        responses: {
          "200": {
            description: "Owned hotels."
          },
          "401": {
            description: "Unauthorized."
          }
        }
      },
      post: {
        tags: [
          "My hotels"
        ],
        summary: "Create a hotel listing",
        security: [
          {
            CookieAuth: []
          }
        ],
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                properties: {
                  name: {
                    type: "string"
                  },
                  city: {
                    type: "string"
                  },
                  country: {
                    type: "string"
                  },
                  description: {
                    type: "string"
                  },
                  type: {
                    type: "string"
                  },
                  adultCount: {
                    type: "integer"
                  },
                  childCount: {
                    type: "integer"
                  },
                  facilities: {
                    type: "string",
                    description: "JSON array or comma-separated list"
                  },
                  pricePerNight: {
                    type: "number"
                  },
                  starRating: {
                    type: "number"
                  },
                  imageFiles: {
                    type: "array",
                    items: {
                      type: "string",
                      format: "binary"
                    },
                    maxItems: 6
                  },
                  videoFiles: {
                    type: "array",
                    items: {
                      type: "string",
                      format: "binary"
                    },
                    maxItems: 3
                  }
                }
              }
            }
          }
        },
        responses: {
          "201": {
            description: "Created listing (pending moderation)."
          },
          "400": {
            description: "Validation or media upload error."
          },
          "401": {
            description: "Unauthorized."
          }
        }
      }
    },
    "/my-hotels/{id}": {
      get: {
        tags: [
          "My hotels"
        ],
        summary: "Get an owned hotel",
        security: [
          {
            CookieAuth: []
          }
        ],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: {
              type: "string"
            }
          }
        ],
        responses: {
          "200": {
            description: "Hotel record."
          },
          "404": {
            description: "Hotel not found."
          }
        }
      }
    },
    "/my-hotels/{hotelId}/inventory": {
      put: {
        tags: ["My hotels"], summary: "Update an owned listing's pause state, room types/rates and blocked dates atomically",
        security: [{ CookieAuth: [] }], parameters: [{ name: "hotelId", in: "path", required: true, schema: { type: "string" } }],
        requestBody: { required: true, content: { "application/json": { schema: { type: "object", required: ["version", "isPaused", "roomTypes", "blockedDates"], properties: {
          version: { type: "integer", minimum: 0 }, isPaused: { type: "boolean" },
          roomTypes: { type: "array", minItems: 1, maxItems: 20, items: { type: "object" } },
          blockedDates: { type: "array", maxItems: 100, items: { type: "object" }, description: "Exclusive end dates, up to 366 nights per range; omit roomTypeId to block all rooms." }
        } } } } },
        responses: { "200": { description: "Updated hotel with a new inventoryVersion." }, "400": { description: "Invalid room, rate or block data." }, "401": { description: "Sign in required." }, "404": { description: "Owned hotel not found." }, "409": { description: "Stale version or insufficient capacity for active bookings." } }
      }
    },
    "/admin/hotels/{id}": {
      get: { tags: ["Admin"], summary: "Detailed listing review, including owner contact and all photos/room types", security: [{ CookieAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "Hotel and owner profile." }, "403": { description: "Administrator required." }, "404": { description: "Hotel not found." } } }
    },
    "/health": { get: { summary: "Application/database readiness", responses: { "200": { description: "Ready." }, "503": { description: "Database unavailable." } } } },
    "/my-hotels/{hotelId}/resubmit": {
      patch: {
        tags: ["My hotels"],
        summary: "Resubmit an owned rejected hotel for admin review",
        security: [{ CookieAuth: [] }],
        parameters: [{ name: "hotelId", in: "path", required: true, schema: { type: "string" } }],
        responses: {
          "200": { description: "Hotel returned to pending and rejection reason cleared. It remains hidden until approved." },
          "400": { description: "Invalid hotel ID." },
          "401": { description: "Sign in required." },
          "404": { description: "Owned hotel not found." },
          "409": { description: "Only rejected hotels can be resubmitted." }
        }
      }
    },
    "/my-hotels/{hotelId}": {
      put: {
        tags: [
          "My hotels"
        ],
        summary: "Update an owned hotel, manage photo order, and append videos",
        security: [
          {
            CookieAuth: []
          }
        ],
        parameters: [
          {
            name: "hotelId",
            in: "path",
            required: true,
            schema: {
              type: "string"
            }
          }
        ],
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                properties: {
                  photoOrder: {
                    type: "string",
                    description: "JSON array containing the desired photo order. Existing photos use their URL; new uploads use new:0, new:1, etc. Omitted photos are removed from the listing. Every new upload must appear once."
                  },
                  originalPhotoUrls: {
                    type: "string",
                    description: "JSON array of the original photo URLs, required with photoOrder. A stale collection returns 409."
                  },
                  imageFiles: {
                    type: "array",
                    items: {
                      type: "string",
                      format: "binary"
                    }
                  },
                  videoFiles: {
                    type: "array",
                    items: {
                      type: "string",
                      format: "binary"
                    }
                  }
                }
              }
            }
          }
        },
        responses: {
          "200": {
            description: "Updated hotel record."
          },
          "400": { description: "Invalid photo references or hotel fields." },
          "409": { description: "Photo collection changed or room capacity is below active bookings." },
          "404": {
            description: "Hotel not found."
          }
        }
      }
    },
    "/my-bookings": {
      get: {
        tags: [
          "My bookings"
        ],
        summary: "List the current user's bookings grouped by hotel",
        security: [
          {
            CookieAuth: []
          }
        ],
        responses: {
          "200": {
            description: "Hotels with the user's bookings."
          },
          "401": {
            description: "Unauthorized."
          }
        }
      }
    },
    "/my-bookings/{hotelId}/{bookingId}": {
      get: {
        tags: ["My bookings"],
        summary: "View one reservation belonging to the signed-in guest",
        security: [{ CookieAuth: [] }],
        parameters: [
          { name: "hotelId", in: "path", required: true, schema: { type: "string" } },
          { name: "bookingId", in: "path", required: true, schema: { type: "string" } }
        ],
        responses: {
          "200": {
            description: "Property, owned booking, and stable MB- reference. Other guests' bookings are excluded.",
            content: { "application/json": { schema: {
              type: "object",
              properties: {
                hotel: { $ref: "#/components/schemas/Hotel" },
                booking: { $ref: "#/components/schemas/Booking" },
                reference: { type: "string", description: "MB- followed by the full uppercase booking ID." }
              }
            } } }
          },
          "400": { description: "Invalid hotel or booking ID." },
          "401": { description: "Sign in required." },
          "404": { description: "Booking not found or belongs to another guest." }
        }
      },
      delete: {
        tags: [
          "My bookings"
        ],
        summary: "Cancel one of the current user's bookings and refund mock payment",
        security: [
          {
            CookieAuth: []
          }
        ],
        parameters: [
          {
            name: "hotelId",
            in: "path",
            required: true,
            schema: {
              type: "string"
            }
          },
          {
            name: "bookingId",
            in: "path",
            required: true,
            schema: {
              type: "string"
            }
          }
        ],
        responses: {
          "200": {
            description: "Booking cancelled. Its history and reference are retained."
          },
          "400": {
            description: "Invalid hotel or booking ID."
          },
          "401": {
            description: "Unauthorized."
          },
          "404": {
            description: "Hotel not found, or the booking does not exist or belongs to another user."
          }
        }
      }
    },
    "/admin/users": {
      get: {
        tags: [
          "Admin"
        ],
        summary: "List users by role, name/email search (q), and optional page (12 per page)",
        security: [
          {
            CookieAuth: []
          }
        ],
        responses: {
          "200": {
            description: "Users without passwords."
          },
          "403": {
            description: "Admin access required."
          }
        }
      }
    },
    "/admin/users/{id}/role": {
      patch: {
        tags: [
          "Admin"
        ],
        summary: "Set a user's role",
        security: [
          {
            CookieAuth: []
          }
        ],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: {
              type: "string"
            }
          }
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: [
                  "role"
                ],
                properties: {
                  role: {
                    type: "string",
                    enum: [
                      "user",
                      "admin"
                    ]
                  }
                }
              }
            }
          }
        },
        responses: {
          "200": {
            description: "Updated user."
          },
          "403": {
            description: "Admin access required."
          }
        }
      }
    },
    "/admin/users/{id}": {
      delete: {
        tags: [
          "Admin"
        ],
        summary: "Delete a user",
        security: [
          {
            CookieAuth: []
          }
        ],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: {
              type: "string"
            }
          }
        ],
        responses: {
          "200": {
            description: "User deleted."
          },
          "403": {
            description: "Admin access required."
          }
        }
      }
    },
    "/admin/hotels": {
      get: {
        tags: [
          "Admin"
        ],
        summary: "List hotels by status, name/destination search (q), and optional page (12 per page)",
        security: [
          {
            CookieAuth: []
          }
        ],
        parameters: [
          {
            name: "status",
            in: "query",
            schema: {
              type: "string",
              enum: [
                "pending",
                "approved",
                "rejected"
              ]
            }
          }
        ],
        responses: {
          "200": {
            description: "Hotel records."
          },
          "403": {
            description: "Admin access required."
          }
        }
      }
    },
    "/admin/hotels/{id}/approve": {
      patch: {
        tags: [
          "Admin"
        ],
        summary: "Approve a hotel",
        security: [
          {
            CookieAuth: []
          }
        ],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: {
              type: "string"
            }
          }
        ],
        responses: {
          "200": {
            description: "Approved hotel."
          },
          "403": {
            description: "Admin access required."
          }
        }
      }
    },
    "/admin/hotels/{id}/reject": {
      patch: {
        tags: [
          "Admin"
        ],
        summary: "Reject a hotel",
        security: [
          {
            CookieAuth: []
          }
        ],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: {
              type: "string"
            }
          }
        ],
        requestBody: {
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  reason: {
                    type: "string"
                  }
                }
              }
            }
          }
        },
        responses: {
          "200": {
            description: "Rejected hotel."
          },
          "403": {
            description: "Admin access required."
          }
        }
      }
    },
    "/admin/bookings": {
      get: {
        tags: [
          "Admin"
        ],
        summary: "List bookings by status, guest/hotel/reference search (q), and optional page (12 per page)",
        security: [
          {
            CookieAuth: []
          }
        ],
        parameters: [
          {
            name: "status",
            in: "query",
            schema: {
              type: "string",
              enum: [
                "pending",
                "approved",
                "rejected"
              ]
            }
          }
        ],
        responses: {
          "200": {
            description: "Booking records."
          },
          "403": {
            description: "Admin access required."
          }
        }
      }
    },
    "/admin/bookings/{hotelId}/{bookingId}/approve": {
      patch: {
        tags: [
          "Admin"
        ],
        summary: "Approve a booking",
        security: [
          {
            CookieAuth: []
          }
        ],
        parameters: [
          {
            name: "hotelId",
            in: "path",
            required: true,
            schema: {
              type: "string"
            }
          },
          {
            name: "bookingId",
            in: "path",
            required: true,
            schema: {
              type: "string"
            }
          }
        ],
        responses: {
          "200": {
            description: "Approved booking."
          },
          "403": {
            description: "Admin access required."
          }
        }
      }
    },
    "/admin/bookings/{hotelId}/{bookingId}/reject": {
      patch: {
        tags: [
          "Admin"
        ],
        summary: "Reject a booking",
        security: [
          {
            CookieAuth: []
          }
        ],
        parameters: [
          {
            name: "hotelId",
            in: "path",
            required: true,
            schema: {
              type: "string"
            }
          },
          {
            name: "bookingId",
            in: "path",
            required: true,
            schema: {
              type: "string"
            }
          }
        ],
        requestBody: {
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  reason: {
                    type: "string"
                  }
                }
              }
            }
          }
        },
        responses: {
          "200": {
            description: "Rejected booking."
          },
          "403": {
            description: "Admin access required."
          }
        }
      }
    },
    "/admin/audit-logs": {
      get: {
        tags: [
          "Admin"
        ],
        summary: "Read recent audit logs",
        security: [
          {
            CookieAuth: []
          }
        ],
        responses: {
          "200": {
            description: "Up to 200 recent audit logs."
          },
          "403": {
            description: "Admin access required."
          }
        }
      }
    },
    "/admin/access-logs": {
      get: {
        tags: [
          "Admin"
        ],
        summary: "Read recent access logs",
        security: [
          {
            CookieAuth: []
          }
        ],
        responses: {
          "200": {
            description: "Up to 500 recent access logs."
          },
          "403": {
            description: "Admin access required."
          }
        }
      }
    }
  }
} as const;

export default openApiDocument;
