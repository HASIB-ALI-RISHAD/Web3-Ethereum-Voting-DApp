// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract Voting {
    struct Candidate {
        uint256 id;
        string name;
        uint256 voteCount;
        string ipfsImageHash;
    }

    mapping(uint256 => Candidate) public candidates;
    mapping(address => uint256) public hasVoted; 

    uint256 public candidatesCount;
    uint256 public totalVotes; 
    uint256 public electionId; 
    address public admin;

    uint256 public constant MAX_VOTES = 3; 

    event CandidateAdded(uint256 id, string name, string ipfsImageHash);
    event VotedEvent(uint256 indexed candidateId, address voter);

    error AlreadyVoted();
    error InvalidCandidate();
    error ElectionEnded(); 
    error AdminCannotVote();

    constructor() {
        admin = msg.sender;
        electionId = 1; 
    }

    function addCandidate(string calldata _name, string calldata _ipfsImageHash) public {
        require(msg.sender == admin, "Only admin can add candidates");
        candidatesCount++;
        candidates[candidatesCount] = Candidate(candidatesCount, _name, 0, _ipfsImageHash);
        
        emit CandidateAdded(candidatesCount, _name, _ipfsImageHash);
    }

    function vote(uint256 _candidateId) public {
        if (msg.sender == admin) revert AdminCannotVote();
        if (totalVotes >= MAX_VOTES) revert ElectionEnded();
        if (hasVoted[msg.sender] == electionId) revert AlreadyVoted();
        if (_candidateId == 0 || _candidateId > candidatesCount) revert InvalidCandidate();

        hasVoted[msg.sender] = electionId; 
        candidates[_candidateId].voteCount++;
        totalVotes++; 

        emit VotedEvent(_candidateId, msg.sender);
    }
    
    event ElectionReset(uint256 newElectionId);

    function resetElection() public {
        require(msg.sender == admin, "Only admin can reset");
        for (uint256 i = 1; i <= candidatesCount; i++) {
            delete candidates[i];
        }
        candidatesCount = 0;
        totalVotes = 0;
        electionId++; 
        emit ElectionReset(electionId);
    }
}
