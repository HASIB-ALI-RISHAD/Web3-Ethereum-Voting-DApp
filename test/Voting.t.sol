// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Test} from "forge-std/Test.sol";
import {Voting} from "../src/Voting.sol";

contract VotingTest is Test {
    Voting public voting;

    address public admin = address(this);
    address public voter1 = makeAddr("voter1");
    address public voter2 = makeAddr("voter2");
    address public voter3 = makeAddr("voter3");
    address public voter4 = makeAddr("voter4");

    function setUp() public {
        voting = new Voting();
    }

    function test_InitialState() public view {
        assertEq(voting.admin(), admin);
        assertEq(voting.electionId(), 1);
        assertEq(voting.candidatesCount(), 0);
        assertEq(voting.totalVotes(), 0);
        assertEq(voting.MAX_VOTES(), 3);
    }

    function test_AddCandidateEmitsEvent() public {
        vm.expectEmit(false, false, false, true);
        emit Voting.CandidateAdded(1, "Alice", "QmAliceHash");

        voting.addCandidate("Alice", "QmAliceHash");

        assertEq(voting.candidatesCount(), 1);
        (uint256 id, string memory name, uint256 voteCount, string memory ipfsHash) = voting.candidates(1);
        assertEq(id, 1);
        assertEq(name, "Alice");
        assertEq(voteCount, 0);
        assertEq(ipfsHash, "QmAliceHash");
    }

    function test_OnlyAdminCanAddCandidate() public {
        vm.prank(voter1);
        vm.expectRevert("Only admin can add candidates");
        voting.addCandidate("Mallory", "QmHash");
    }

    function test_AdminCannotVote() public {
        voting.addCandidate("Alice", "QmAliceHash");
        vm.expectRevert(Voting.AdminCannotVote.selector);
        voting.vote(1);
    }

    function test_VoteEmitsEventAndPreventsDoubleVoting() public {
        voting.addCandidate("Alice", "QmAliceHash");

        vm.prank(voter1);
        vm.expectEmit(true, false, false, true);
        emit Voting.VotedEvent(1, voter1);
        voting.vote(1);

        (, , uint256 voteCount, ) = voting.candidates(1);
        assertEq(voteCount, 1);
        assertEq(voting.totalVotes(), 1);
        assertEq(voting.hasVoted(voter1), 1);

        vm.prank(voter1);
        vm.expectRevert(Voting.AlreadyVoted.selector);
        voting.vote(1);
    }

    function test_InvalidCandidateReverts() public {
        voting.addCandidate("Alice", "QmAliceHash");

        vm.prank(voter1);
        vm.expectRevert(Voting.InvalidCandidate.selector);
        voting.vote(0);

        vm.prank(voter1);
        vm.expectRevert(Voting.InvalidCandidate.selector);
        voting.vote(2);
    }

    function test_ElectionEndsAtMaxVotesAndResetAllowsNewRound() public {
        voting.addCandidate("Alice", "QmAliceHash");
        voting.addCandidate("Bob", "QmBobHash");

        // Cast 3 votes (MAX_VOTES = 3)
        vm.prank(voter1);
        voting.vote(1);
        vm.prank(voter2);
        voting.vote(1);
        vm.prank(voter3);
        voting.vote(2);

        assertEq(voting.totalVotes(), 3);

        // 4th voter reverts with ElectionEnded
        vm.prank(voter4);
        vm.expectRevert(Voting.ElectionEnded.selector);
        voting.vote(1);

        // Non-admin cannot reset
        vm.prank(voter1);
        vm.expectRevert("Only admin can reset");
        voting.resetElection();

        // Admin resets election -> clears candidates & votes, increments electionId to 2
        vm.expectEmit(false, false, false, true);
        emit Voting.ElectionReset(2);
        voting.resetElection();

        assertEq(voting.candidatesCount(), 0);
        assertEq(voting.totalVotes(), 0);
        assertEq(voting.electionId(), 2);

        // Add fresh candidate and verify voter1 can vote again in round 2
        voting.addCandidate("Charlie", "QmCharlieHash");
        vm.prank(voter1);
        voting.vote(1);

        (, string memory name, uint256 votes, ) = voting.candidates(1);
        assertEq(name, "Charlie");
        assertEq(votes, 1);
        assertEq(voting.hasVoted(voter1), 2);
    }
}
