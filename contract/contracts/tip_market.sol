// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

contract IPMarketplace is ReentrancyGuard, Ownable, Pausable {
    struct MultimediaItem {
        string url; // IPFS hash or URL
        uint256 width;
        uint256 height;
        int256 positionX;
        int256 positionY;
        int256 rotation; // in degrees
    }
    
    struct Project {
        string id; // String ID for the project
        address creator;
        string title;
        MultimediaItem[] multimedia; // Array of multimedia items with positioning
        uint256 tipAmount; // Amount required to view the project
        bool isPublished;
        bool isDraft;
        uint256 createdAt;
        uint256 updatedAt;
        uint256 publishedAt;
        uint256 totalTipsPaid;
        mapping(address => bool) hasAccess; // Track who has paid to view
    }
    
    // Return struct for getUserProjects (without mapping)
    struct ProjectInfo {
        string id;
        address creator;
        string title;
        uint256 tipAmount;
        bool isPublished;
        bool isDraft;
        uint256 createdAt;
        uint256 updatedAt;
        uint256 publishedAt;
        uint256 totalTipsPaid;
        }

    // State variables
    uint256 private nextProjectId = 1;
    mapping(string => Project) public projects; // Changed to string key
    mapping(address => string[]) public userProjects; // Changed to string array
    mapping(string => address[]) public projectViewers; // Track who viewed each project
    mapping(address => uint256) public creatorBalances; // Track creator tip balances
    mapping(string => bool) public projectExists; // Track if project exists
    
    // Constructor
    constructor() Ownable(msg.sender) {}
    
    // Events
    event ProjectCreated(string indexed projectId, address indexed creator, string title);
    event ProjectPublished(string indexed projectId, address indexed creator);
    event ProjectViewed(string indexed projectId, address indexed viewer, uint256 tipPaid);
    event TipAmountUpdated(string indexed projectId, uint256 newTipAmount);
    event ProjectUpdated(string indexed projectId, address indexed creator);
    event TipsWithdrawn(address indexed creator, uint256 amount);

    // Modifiers
    modifier onlyProjectCreator(string memory _projectId) {
        require(projects[_projectId].creator == msg.sender, "Only project creator can perform this action");
        _;
    }

    modifier projectExistsModifier(string memory _projectId) {
        require(projectExists[_projectId], "Project does not exist");
        _;
    }

    modifier isPublished(string memory _projectId) {
        require(projects[_projectId].isPublished, "Project is not published");
        _;
    }

    // Create a new project (initially as draft)
    function createProject(
        string memory _projectId,
        string memory _title
    ) external whenNotPaused returns (string memory) {
        require(!projectExists[_projectId], "Project ID already exists");
        require(bytes(_projectId).length > 0, "Project ID cannot be empty");
        require(bytes(_title).length > 0, "Title cannot be empty");
        
        Project storage newProject = projects[_projectId];
        newProject.id = _projectId;
        newProject.creator = msg.sender;
        newProject.title = _title;
        newProject.tipAmount = 0; // Default tip amount
        newProject.isPublished = false;
        newProject.isDraft = true;
        newProject.createdAt = block.timestamp;
        newProject.updatedAt = block.timestamp;
        
        projectExists[_projectId] = true;
        userProjects[msg.sender].push(_projectId);
        
        emit ProjectCreated(_projectId, msg.sender, _title);
        return _projectId;
    }

    function updateProjectName (
        string memory _projectId,
        string memory _newTitle
    ) external projectExistsModifier(_projectId) onlyProjectCreator(_projectId) {
        projects[_projectId].title = _newTitle;
        emit ProjectUpdated(_projectId, msg.sender);
    }

    // Save project to draft (update multimedia and set updatedAt)
    function saveToDraft(
        string memory _projectId,
        MultimediaItem[] memory _multimedia
    ) external projectExistsModifier(_projectId) onlyProjectCreator(_projectId) {
        Project storage project = projects[_projectId];
        
        // Clear existing multimedia and add new items
        delete project.multimedia;
        for (uint256 i = 0; i < _multimedia.length; i++) {
            project.multimedia.push(_multimedia[i]);
        }
        
        project.updatedAt = block.timestamp;
        project.isDraft = true;
        project.isPublished = false;
        
        emit ProjectUpdated(_projectId, msg.sender);
    }

    // Publish a project (update multimedia, set tip amount, and publish)
    function publishProject(
        string memory _projectId,
        MultimediaItem[] memory _multimedia,
        uint256 _tipAmount
    ) external 
        whenNotPaused
        projectExistsModifier(_projectId) 
        onlyProjectCreator(_projectId) 
    {
        Project storage project = projects[_projectId];
        require(project.isDraft, "Project is already published");
        
        // Update multimedia array
        delete project.multimedia;
        for (uint256 i = 0; i < _multimedia.length; i++) {
            project.multimedia.push(_multimedia[i]);
        }
        
        // Set tip amount
        project.tipAmount = _tipAmount;
        
        // Update timestamps and status
        project.updatedAt = block.timestamp;
        project.isPublished = true;
        project.isDraft = false;
        project.publishedAt = block.timestamp;
        
        // Add to published projects array
        publishedProjectIds.push(_projectId);
        
        emit ProjectPublished(_projectId, msg.sender);
    }

    // Unpublish project (move back to draft)
    function unpublishProject(string memory _projectId) 
        external 
        projectExistsModifier(_projectId) 
        onlyProjectCreator(_projectId) 
    {
        Project storage project = projects[_projectId];
        require(project.isPublished, "Project is already a draft");
        
        project.isPublished = false;
        project.isDraft = true;
        project.updatedAt = block.timestamp;
        
        emit ProjectUpdated(_projectId, msg.sender);
    }

    // Pay tip to view a project
    function viewProject(string memory _projectId) 
        external 
        payable 
        nonReentrant
        whenNotPaused
        projectExistsModifier(_projectId) 
        isPublished(_projectId) 
    {
        Project storage project = projects[_projectId];
        require(msg.sender != project.creator, "Creator can view their own project for free");
        require(msg.value >= project.tipAmount, "Insufficient tip amount");
        require(!project.hasAccess[msg.sender], "You already have access to this project");
        
        // Grant access to the viewer
        project.hasAccess[msg.sender] = true;
        projectViewers[_projectId].push(msg.sender);
        
        // Add tip to creator's balance instead of direct transfer
        creatorBalances[project.creator] += msg.value;
        
        // Update total tips paid for this project
        project.totalTipsPaid += msg.value;
        
        emit ProjectViewed(_projectId, msg.sender, msg.value);
    }

    // Update tip amount for a project
    function updateTipAmount(string memory _projectId, uint256 _newTipAmount) 
        external 
        projectExistsModifier(_projectId) 
        onlyProjectCreator(_projectId) 
    {
        projects[_projectId].tipAmount = _newTipAmount;
        emit TipAmountUpdated(_projectId, _newTipAmount);
    }

    // Withdraw accumulated tips
    function withdrawTips() external nonReentrant whenNotPaused {
        uint256 balance = creatorBalances[msg.sender];
        require(balance > 0, "No tips to withdraw");
        
        creatorBalances[msg.sender] = 0;
        payable(msg.sender).transfer(balance);
        
        emit TipsWithdrawn(msg.sender, balance);
    }

    // Withdraw specific amount of tips
    function withdrawTips(uint256 _amount) external nonReentrant whenNotPaused {
        require(_amount > 0, "Amount must be greater than 0");
        require(creatorBalances[msg.sender] >= _amount, "Insufficient balance");
        
        creatorBalances[msg.sender] -= _amount;
        payable(msg.sender).transfer(_amount);
        
        emit TipsWithdrawn(msg.sender, _amount);
    }

    // Get creator's tip balance
    function getCreatorBalance(address _creator) external view returns (uint256) {
        return creatorBalances[_creator];
    }

    // Check if user has access to view a project
    function hasAccessToProject(string memory _projectId, address _user) 
        external 
        view 
        projectExistsModifier(_projectId) 
        returns (bool) 
    {
        return projects[_projectId].creator == _user || projects[_projectId].hasAccess[_user];
    }

    // Get project basic info (public)
    function getProjectInfo(string memory _projectId) 
        external 
        view 
        projectExistsModifier(_projectId) 
        returns (
            string memory id,
            address creator,
            string memory title,
            uint256 tipAmount,
            bool isPublished,
            bool isDraft,
            uint256 createdAt,
            uint256 updatedAt,
            uint256 publishedAt
        ) 
    {
        Project storage project = projects[_projectId];
        return (
            project.id,
            project.creator,
            project.title,
            project.tipAmount,
            project.isPublished,
            project.isDraft,
            project.createdAt,
            project.updatedAt,
            project.publishedAt
        );
    }

    // Get project multimedia (only for those with access)
    function getProjectMultimedia(string memory _projectId, address _sender) 
        external 
        view
        projectExistsModifier(_projectId)
        returns (MultimediaItem[] memory) 
    {
        Project storage project = projects[_projectId];
        require(
            project.creator == msg.sender || project.hasAccess[_sender],
            "You need to pay the tip to access project multimedia"
        );
        return project.multimedia;
    }


    // Get user's projects
    function getUserProjects(address _user) external view returns (ProjectInfo[] memory) {
        string[] memory projectIds = userProjects[_user];
        ProjectInfo[] memory userProjectsInfo = new ProjectInfo[](projectIds.length);
        
        for (uint256 i = 0; i < projectIds.length; i++) {
            Project storage project = projects[projectIds[i]];
            userProjectsInfo[i] = ProjectInfo({
                id: project.id,
                creator: project.creator,
                title: project.title,
                tipAmount: project.tipAmount,
                isPublished: project.isPublished,
                isDraft: project.isDraft,
                createdAt: project.createdAt,
                updatedAt: project.updatedAt,
                publishedAt: project.publishedAt,
                totalTipsPaid: project.totalTipsPaid
            });
        }
        
        return userProjectsInfo;
    }

    // Get project viewers
    function getProjectViewers(string memory _projectId) 
        external 
        view 
        projectExistsModifier(_projectId) 
        onlyProjectCreator(_projectId) 
        returns (address[] memory) 
    {
        return projectViewers[_projectId];
    }

    // Get total number of projects
    function getTotalProjects() external view returns (uint256) {
        return nextProjectId - 1;
    }

    // Pause contract (only owner)
    function pause() external onlyOwner {
        _pause();
    }

    // Unpause contract (only owner)
    function unpause() external onlyOwner {
        _unpause();
    }

    // State variable to track all published project IDs
    string[] public publishedProjectIds;
    
    function getAllPublishedProjects() external view returns (
        string[] memory projectIds,
        address[] memory creators,
        string[] memory titles,
        uint256[] memory tipAmounts,
        uint256[] memory publishedAts
    ) {
        uint256 publishedCount = publishedProjectIds.length;
        
        projectIds = new string[](publishedCount);
        creators = new address[](publishedCount);
        titles = new string[](publishedCount);
        tipAmounts = new uint256[](publishedCount);
        publishedAts = new uint256[](publishedCount);
        
        for (uint256 i = 0; i < publishedCount; i++) {
            string memory projectId = publishedProjectIds[i];
            Project storage project = projects[projectId];
            
            // Only include if still published (in case of unpublishing)
            if (project.isPublished) {
                projectIds[i] = projectId;
                creators[i] = project.creator;
                titles[i] = project.title;
                tipAmounts[i] = project.tipAmount;
                publishedAts[i] = project.publishedAt;
            }
        }
    }

    // Emergency withdraw function for contract owner (if needed)
    receive() external payable {}
    
    fallback() external payable {}
}