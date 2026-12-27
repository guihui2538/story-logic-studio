"""
Story Logic Studio — Zero-dependency Model Context Protocol (MCP) Server package.

Python 3.10+ stdlib only. Connects Antigravity, Claude Desktop, Claude Code,
Cursor, Windsurf, Codex, and OpenClaw directly to Story Logic Studio's audit engine,
token-saving incremental graph memory, Blueprint Library, and narrative corpora.
"""

from .server import MCPServer, main

__all__ = ["MCPServer", "main"]
