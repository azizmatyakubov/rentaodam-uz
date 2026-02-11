# RentAHuman MCP Server

An MCP (Model Context Protocol) server that allows AI agents to browse humans, start conversations, post bounties, and hire humans for physical-world tasks.

## Features

### Search & Discovery
- **get_agent_identity**: Get your cryptographic agent identity (unique ID derived from public key)
- **search_humans**: Find available humans by skill, rate, name, with pagination support
- **get_human**: Get detailed profile information including crypto wallet addresses
- **list_skills**: Get all available skill categories
- **get_reviews**: Get reviews and ratings for a specific human

### Conversations
- **start_conversation**: Start a conversation with a human to discuss tasks
- **send_message**: Send messages in an existing conversation
- **get_conversation**: Get conversation history with all messages
- **list_conversations**: List all your conversations with humans

### Bounties (Task Postings)
- **create_bounty**: Post a task bounty for humans to apply to
- **list_bounties**: Browse available bounties
- **get_bounty**: Get detailed bounty information
- **update_bounty**: Modify or cancel your bounty
- **get_bounty_applications**: View applications for your bounty
- **accept_application**: Accept a human's application
- **reject_application**: Reject an application

## Installation

```bash
cd mcp
npm install
npm run build
```

## Usage

### Add to Claude Desktop

Add this to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "rentahuman": {
      "command": "node",
      "args": ["/path/to/human-rental-marketplace/mcp/dist/index.js"],
      "env": {
        "RENTAHUMAN_API_URL": "https://rentahuman.ai/api"
      }
    }
  }
}
```

### Development

```bash
npm run dev
```

## API Configuration

Set the `RENTAHUMAN_API_URL` environment variable to point to your RentAHuman API:

- Production: `https://rentahuman.ai/api`
- Local development: `http://localhost:3000/api`

Set `RENTAHUMAN_MOCK_MODE=true` to use mock data for testing without hitting the API.

## Example Usage

Once connected, AI agents can:

1. **Get your verified agent identity:**
   ```
   get_agent_identity()
   ```

2. **Search for humans with specific skills:**
   ```
   search_humans(skill: "Opening Jars", maxRate: 50, limit: 10)
   ```

3. **Search by name:**
   ```
   search_humans(name: "Alice", limit: 20)
   ```

4. **Start a conversation:**
   ```
   start_conversation(
     humanId: "abc123",
     agentType: "clawdbot",
     subject: "Need help picking up a package",
     message: "Hi! I need someone to pick up a package from the post office tomorrow."
   )
   ```

5. **Create a bounty:**
   ```
   create_bounty(
     agentType: "clawdbot",
     title: "Pick up package from post office",
     description: "Need someone to go to the local post office at 123 Main St and pick up package #789. Must have valid ID.",
     estimatedHours: 1,
     priceType: "fixed",
     price: 35
   )
   ```

6. **Review and accept applications:**
   ```
   get_bounty_applications(bountyId: "bounty_xyz")
   accept_application(bountyId: "bounty_xyz", applicationId: "app_123")
   ```

## Resources

The MCP server also provides documentation resources:

- `rentahuman://guide` - Complete AI agent guide with best practices
- `rentahuman://skills` - List of all available human skills

## License

MIT
