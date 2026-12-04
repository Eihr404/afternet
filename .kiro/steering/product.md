---
inclusion: always
---

# AfterNet — Product

## What AfterNet Is

AfterNet is a local communication and file-sharing infrastructure that keeps an organization operational when Internet access is unavailable. It runs on a single server inside a LAN and is accessible from any device on that network through a standard web browser — no installation required on client devices.

AfterNet is built for Kiroween 2026, Skeleton Crew category, as a functional, demonstrable MVP.

## Problem

Organizations depend on cloud services for internal communication and file sharing. When Internet connectivity fails — due to outages, disasters, or intentional isolation — those services become unavailable, halting coordination and information flow. AfterNet eliminates that dependency by providing equivalent core capabilities entirely within the local network.

## Goals

- Enable real-time private messaging between users on the same LAN without Internet.
- Enable file upload, listing, and download between users on the same LAN without Internet.
- Require no client-side installation: access via browser on any device (desktop or mobile).
- Be simple enough to set up and demonstrate within a hackathon context.

## Users

The intended users for the MVP are members of an organization or team sharing a local network — a small office, a facility, or a temporary operations center. All users interact through a web browser. One person operates the server.

## Applications

AfterNet consists of two independent applications sharing a common library:

**AfterMail** — Local messaging
- User registration and login
- List of registered users
- Real-time private messaging
- Persistent message history

**AfterDrive** — Local file sharing
- User registration and login
- File upload with owner identification
- Listing of all shared files
- File download
- Local persistence of files and metadata

Both applications are autonomous: each can run independently and each manages its own database.

## MVP Scope

The MVP delivers the features listed above under each application. No feature outside this list is in scope.

## Out of Scope

The following are explicitly excluded from this MVP:

- Group chats or broadcast messaging
- File deletion, renaming, or access control beyond ownership identification
- User roles, admin panels, or user management beyond basic registration
- Automatic device discovery (mDNS, Bluetooth, mesh networking)
- Push notifications
- End-to-end encryption
- Mobile native applications
- Integration with any external service
- Multi-server or federated deployments
