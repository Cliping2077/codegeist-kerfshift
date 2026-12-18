# Kerfshift data handling

Effective 18 December 2026. This notice covers the Kerfshift Forge app for Jira Cloud, including its Rovo action.

## Data used

The sample board solves synthetic or manually edited dimensions locally. Live requests use the signed-in caller’s Jira access. The app requests the work item key and ID, project, description, status and last update time for the keys supplied by the user. It reads the job card from the description to calculate a stock layout and checks the selected items again for changes. The Forge handler checks caller context. It returns plan data such as keys, profile identifiers and dimensions or a short error code.

## Storage and recipients

Kerfshift does not maintain its own database, send job data to a third-party analytics service or write back to Jira. Input and results are held in memory for calculation and display. The app does not intentionally log raw Jira descriptions. Jira content, Forge platform operations and Rovo conversations are subject to Atlassian and organizational policies. Agent prompts and results may contain identifiers and measurements. Users control where they paste exported sheets. Do not submit sensitive personal details in job cards or prompts.

## Controls and support

Clear the board with Reset or close it. Manage work item access and retention in Jira and conversation history in the relevant Atlassian product. Site administrators control installation and removal. To report a concern, [contact the maintainer via GitHub](https://github.com/Cliping2077/codegeist-kerfshift/issues). Reports are public. Include no credentials, customer details or confidential data.
