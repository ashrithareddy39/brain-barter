import { useEffect, useState, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { useNavigate, Link } from "react-router-dom";
import { sendRequest, getRequests, updateRequestStatus, ConnectionRequest, getUserById, getAllUsers, User } from "@/lib/firebase";
import { findEnhancedMatches, findEmbeddingMatches, getMatchExplanation } from "@/lib/matchingAlgorithm";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Users, BarChart3, Clock, Plus, UserPen, MessageSquare, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import SkillCard from "@/components/SkillCard";
import ProfileCard from "@/components/ProfileCard";

const Dashboard = () => {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [userProfiles, setUserProfiles] = useState<any[]>([]);
  const [requests, setRequests] = useState<ConnectionRequest[]>([]);
  const [requestUsers, setRequestUsers] = useState<Record<string, User>>({});
  const [matches, setMatches] = useState<any[]>([]);
  const openAIKey = import.meta.env.VITE_OPENAI_API_KEY; // set this in .env.local to enable embeddings

  useEffect(() => {
    if (!currentUser) {
      navigate("/");
    } else {
      // Check if user has completed profile setup
      const profileData = localStorage.getItem(`profile_${currentUser.uid}`);
      if (!profileData) {
        // User needs to set up profile first
        navigate("/profile");
        return;
      }
      // Load all user profiles from localStorage
      loadUserProfiles();
      loadRequests();
    }
  }, [currentUser, navigate]);

  const loadRequests = async () => {
    if (!currentUser) return;
    const reqs = await getRequests(currentUser.uid);
    setRequests(reqs);
    
    const users: Record<string, User> = {};
    for (const r of reqs) {
      const otherId = r.fromUid === currentUser.uid ? r.toUid : r.fromUid;
      if (!users[otherId]) {
        const u = await getUserById(otherId);
        if (u) users[otherId] = u;
      }
    }
    setRequestUsers(users);
  };

  // Count pending incoming requests
  const pendingRequestCount = requests.filter(
    r => r.toUid === currentUser?.uid && r.status === 'pending'
  ).length;

  const handleConnect = async (uid: string) => {
    if (!currentUser) return;
    try {
      await sendRequest(currentUser.uid, uid);
      toast.success("Connection request sent successfully!");
      loadRequests();
    } catch (err: any) {
      toast.error(err.message || "Failed to send request.");
    }
  };

  const handleRequestAction = async (reqId: string, status: 'accepted' | 'rejected') => {
    try {
      await updateRequestStatus(reqId, status);
      toast.success(`Request ${status}!`);
      loadRequests();
    } catch (err: any) {
      toast.error("Failed to update request.");
    }
  };

  const loadUserProfiles = async () => {
    const profiles = await getAllUsers();
    setUserProfiles(profiles);
  };

  const skills = [
    { id: "1", name: "John Smith", skill: "React Development", image: "https://via.placeholder.com/150", category: "Development", seeking: ["UX Design", "API Integration"] },
    { id: "2", name: "Emily Chen", skill: "UI/UX Design", image: "https://via.placeholder.com/150", category: "Design", seeking: ["React", "Frontend"] },
    { id: "3", name: "Marcus Lee", skill: "Backend Development", image: "https://via.placeholder.com/150", category: "Development", seeking: ["Database", "Cloud"]} ,
    { id: "4", name: "Sarah Jones", skill: "Data Science", image: "https://via.placeholder.com/150", category: "Analytics", seeking: ["Machine Learning", "Python"] },
  ];

  const profiles = [
    {
      id: 1,
      name: "John Doe",
      avatar: "https://via.placeholder.com/150",
      role: "Frontend Developer",
      skills: ["React", "JavaScript", "HTML", "CSS"],
      interests: ["UI/UX", "Accessibility"],
      bio: "Passionate about creating beautiful and functional user interfaces.",
      seeking: ["Backend Development", "Database Design"]
    },
    {
      id: 2,
      name: "Jane Smith",
      avatar: "https://via.placeholder.com/150",
      role: "Backend Developer",
      skills: ["Node.js", "Express", "PostgreSQL", "MongoDB"],
      interests: ["API Design", "Database Management"],
      bio: "Experienced in building scalable and efficient backend systems.",
      seeking: ["React", "Frontend Development"]
    },
    {
      id: 3,
      name: "Alex Johnson",
      avatar: "https://via.placeholder.com/150",
      role: "UI/UX Designer",
      skills: ["Figma", "Sketch", "Adobe XD", "Prototyping"],
      interests: ["User Research", "Design Systems"],
      bio: "Creative designer focused on user-centered design solutions.",
      seeking: ["React", "JavaScript"]
    },
    {
      id: 4,
      name: "Maria Garcia",
      avatar: "https://via.placeholder.com/150",
      role: "Data Scientist",
      skills: ["Python", "Machine Learning", "Pandas", "TensorFlow"],
      interests: ["AI", "Big Data"],
      bio: "Data enthusiast turning insights into actionable strategies.",
      seeking: ["Web Development", "Visualization"]
    }
  ];

  // Get current user's profile
  const currentUserProfile = userProfiles.find(profile => profile.uid === currentUser?.uid);

  useEffect(() => {
    let active = true;

    const loadMatches = async () => {
      if (!currentUserProfile || !currentUserProfile.skills || !currentUserProfile.seeking) {
        setMatches([]);
        return;
      }

      const otherUsers = [
        ...userProfiles.filter(profile => profile.uid !== currentUserProfile.uid),
        ...profiles.map(p => ({
          uid: `dummy_${p.id}`,
          displayName: p.name,
          photoURL: p.avatar,
          occupation: p.role,
          skills: p.skills,
          seeking: p.seeking
        }))
      ];

      try {
        const profileMatches = openAIKey
          ? await findEmbeddingMatches(currentUserProfile, otherUsers, openAIKey)
          : findEnhancedMatches(currentUserProfile, otherUsers);

        if (active) {
          setMatches(profileMatches.length > 0 ? [{ profile: currentUserProfile, matches: profileMatches }] : []);
        }
      } catch (error) {
        console.error("Error loading AI matches:", error);
        if (active) {
          const fallbackMatches = findEnhancedMatches(currentUserProfile, otherUsers);
          setMatches(fallbackMatches.length > 0 ? [{ profile: currentUserProfile, matches: fallbackMatches }] : []);
        }
      }
    };

    loadMatches();

    return () => {
      active = false;
    };
  }, [currentUserProfile, userProfiles, openAIKey]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  const realSkills = userProfiles
    .filter(profile => profile.uid !== currentUser?.uid)
    .flatMap(profile => (profile.skills || []).map((skill: string, index: number) => ({
      id: `${profile.uid}_skill_${index}`,
      name: profile.displayName,
      skill: skill,
      image: profile.photoURL || "https://via.placeholder.com/150",
      category: "User Skill",
      seeking: profile.seeking || []
    })));

  const filteredSkills = realSkills.filter(s =>
    s.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.skill?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const allProfiles = [
    ...userProfiles.map(p => ({
      ...p,
      id: p.uid,
      name: p.displayName || p.name || "Anonymous User",
      avatar: p.photoURL || p.avatar || "https://via.placeholder.com/150",
      role: p.occupation || p.role || "Professional",
      interests: p.seeking || p.interests || [],
      skills: p.skills || [],
      bio: p.bio || "No bio provided"
    })),
    ...profiles
  ];

  const filteredProfiles = allProfiles.filter(profile => 
    profile.id !== currentUser?.uid && (
      profile.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      profile.skills.some((skill: string) => skill.toLowerCase().includes(searchTerm.toLowerCase()))
    )
  );

  if (!currentUser) {
    return null;
  }

  return (
    <div className="min-h-screen bg-brainbarter-light">
      <header className="bg-brainbarter-dark shadow-md py-0 sticky top-0 z-50">
        <div className="container mx-auto flex items-center justify-between px-4 h-16">
          {/* Brain Barter Title with Styled Colors */}
          <h1 className="text-2xl font-extrabold tracking-tight">
            <span className="text-brainbarter-sage">Brain</span>{" "}
            <span className="text-white">Barter</span>
          </h1>

          {/* Navigation */}
          <div className="flex items-center space-x-3">
            <Input
              type="search"
              placeholder="Search skills or people..."
              className="md:w-72 bg-white/10 border-white/20 text-white placeholder:text-white/40 focus:bg-white focus:text-brainbarter-dark focus:placeholder:text-gray-400"
              value={searchTerm}
              onChange={handleSearchChange}
            />
            <Button className="bg-brainbarter-sage hover:bg-brainbarter-mint text-white border-0">
              <Plus className="mr-2 h-4 w-4" />
              Add Skill
            </Button>
            {/* Messages Section */}
            <Link to="/messages" className="relative">
              <Button variant="outline" className="bg-transparent border-white/20 text-white hover:bg-white/10 hover:text-white">
                <MessageSquare className="mr-2 h-4 w-4" />
                Messages
              </Button>
              {pendingRequestCount > 0 && (
                <span className="absolute top-0 right-0 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white transform translate-x-1/2 -translate-y-1/2 bg-emerald-800 rounded-full">
                  {pendingRequestCount}
                </span>
              )}
            </Link>
            {/* Manage Profile */}
            <Link to="/profile">
              <Button variant="outline" className="bg-transparent border-white/20 text-white hover:bg-white/10 hover:text-white">
                <UserPen className="mr-2 h-4 w-4" />
                Manage Profile
              </Button>
            </Link>
            {/* Logout */}
            <Button
              variant="outline"
              onClick={logout}
              className="bg-transparent border-red-400/40 text-red-400 hover:bg-emerald-500/10 hover:text-red-300 hover:border-red-400/60"
            >
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto mt-8 p-4">
        <Tabs defaultValue="matches" className="space-y-6">
          <TabsList className="bg-white border border-gray-200 shadow-sm p-1 rounded-xl">
            <TabsTrigger value="matches" className="data-[state=active]:bg-brainbarter-sage data-[state=active]:text-white rounded-lg font-medium">
              <Users className="mr-2 h-4 w-4" />
              Matches
            </TabsTrigger>
            <TabsTrigger value="skills" className="data-[state=active]:bg-brainbarter-sage data-[state=active]:text-white rounded-lg font-medium">
              <BarChart3 className="mr-2 h-4 w-4" />
              Skills
            </TabsTrigger>
            <TabsTrigger value="profiles" className="data-[state=active]:bg-brainbarter-sage data-[state=active]:text-white rounded-lg font-medium">
              <Users className="mr-2 h-4 w-4" />
              Profiles
            </TabsTrigger>
            <TabsTrigger value="requests" className="data-[state=active]:bg-brainbarter-sage data-[state=active]:text-white rounded-lg font-medium relative">
              <Clock className="mr-2 h-4 w-4" />
              Requests
              {pendingRequestCount > 0 && (
                <span className="absolute top-1 right-1 inline-flex items-center justify-center w-5 h-5 text-xs font-bold text-white bg-emerald-800 rounded-full">
                  {pendingRequestCount}
                </span>
              )}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="matches" className="space-y-4">
            {currentUserProfile && currentUserProfile.skills && currentUserProfile.seeking ? (
              matches.length > 0 ? (
                matches.map(({ profile, matches: profileMatches }) => (
                  <Card key={profile.uid} className="p-4">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-3">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={profile.photoURL} alt={profile.displayName} />
                          <AvatarFallback>{profile.displayName?.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-semibold">{profile.displayName}</div>
                          <div className="text-sm text-muted-foreground">{profile.occupation || 'Professional'}</div>
                        </div>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div>
                          <h4 className="font-medium mb-2">Your Skills: {profile.skills.join(', ')}</h4>
                          <h4 className="font-medium mb-2">Seeking: {profile.seeking.join(', ')}</h4>
                        </div>
                        <div>
                          <h4 className="font-medium mb-3">Recommended Matches:</h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {profileMatches.map((match) => (
                              <Card key={match.uid} className={`p-3 border-l-4 ${match.bidirectionalMatch ? 'border-l-emerald-500 bg-emerald-50/30' : 'border-l-brainbarter-sage'}`}>
                                <div className="flex items-start gap-3">
                                  <Avatar className="h-8 w-8">
                                    <AvatarImage src={match.photoURL} alt={match.displayName} />
                                    <AvatarFallback>{match.displayName?.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                                  </Avatar>
                                  <div className="flex-1">
                                    <div className="font-medium flex items-center gap-2">
                                      {match.displayName}
                                      {match.bidirectionalMatch && (
                                        <span className="text-xs bg-emerald-500 text-white px-2 py-0.5 rounded-full">Mutual Match!</span>
                                      )}
                                    </div>
                                    <div className="text-sm text-muted-foreground">{match.occupation || 'Professional'}</div>
                                    <div className="text-xs mt-1 flex items-center gap-2">
                                      <span className="font-medium text-brainbarter-sage">
                                        Match Score: {Math.round(match.matchScore * 10) / 10}/5
                                      </span>
                                      <div className="flex gap-0.5">
                                        {Array.from({ length: 5 }).map((_, i) => (
                                          <div
                                            key={i}
                                            className={`h-1.5 w-1.5 rounded-full ${i < Math.round(match.matchScore) ? 'bg-brainbarter-sage' : 'bg-gray-300'}`}
                                          />
                                        ))}
                                      </div>
                                    </div>
                                    <div className="text-xs text-muted-foreground mt-1">
                                      {match.matchReasons.join(' • ')}
                                    </div>
                                    <Button 
                                      size="sm" 
                                      className="mt-2 bg-brainbarter-sage hover:bg-brainbarter-mint text-white"
                                      onClick={() => handleConnect(match.uid)}
                                    >
                                      Connect
                                    </Button>
                                  </div>
                                </div>
                              </Card>
                            ))}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <Card className="p-6 text-center">
                  <CardContent>
                    <Users className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No Matches Found</h3>
                    <p className="text-muted-foreground mb-4">
                      We couldn't find any skill matches for you yet. Complete your profile with skills you can teach and skills you want to learn.
                    </p>
                    <Button onClick={() => navigate('/profile')} className="bg-brainbarter-sage hover:bg-brainbarter-mint text-white">
                      Update Profile
                    </Button>
                  </CardContent>
                </Card>
              )
            ) : (
              <Card className="p-6 text-center">
                <CardContent>
                  <UserPen className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Complete Your Profile</h3>
                  <p className="text-muted-foreground mb-4">
                    To see personalized skill matches, please update your profile with the skills you can teach and the skills you want to learn.
                  </p>
                  <Button onClick={() => navigate('/profile')} className="bg-brainbarter-sage hover:bg-brainbarter-mint text-white">
                    Set Up Profile
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>
          <TabsContent value="skills" className="space-y-2">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredSkills.map((skill) => (
                <SkillCard 
                  key={skill.id}
                  id={skill.id}
                  name={skill.name}
                  skill={skill.skill}
                  image={skill.image}
                  category={skill.category}
                  seeking={skill.seeking}
                />
              ))}
            </div>
          </TabsContent>
          <TabsContent value="profiles" className="space-y-2">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredProfiles.map((profile) => (
                <ProfileCard key={profile.id} user={profile} onConnect={() => handleConnect(String(profile.id).startsWith('dummy_') ? String(profile.id) : (profile.uid || profile.id))} />
              ))}
            </div>
          </TabsContent>
          <TabsContent value="requests" className="space-y-4">
            {requests.length === 0 ? (
              <Card className="p-6 text-center text-muted-foreground">
                <Clock className="mx-auto h-12 w-12 mb-4 text-gray-300" />
                No requests available at the moment.
              </Card>
            ) : (
              <div className="space-y-4">
                {requests.reverse().map((req) => {
                  const isIncoming = req.toUid === currentUser?.uid;
                  const otherUser = requestUsers[isIncoming ? req.fromUid : req.toUid];
                  
                  if (!otherUser) return null;

                  return (
                    <Card key={req.id} className="p-4 flex flex-col md:flex-row items-center justify-between gap-4">
                      <div className="flex items-center gap-4 w-full">
                        <Avatar className="h-12 w-12 border-2 border-gray-100">
                          <AvatarImage src={otherUser.photoURL} />
                          <AvatarFallback className="bg-brainbarter-sage/20 text-brainbarter-sage font-medium">
                            {otherUser.displayName?.substring(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-semibold text-lg">{otherUser.displayName}</div>
                          <div className="text-sm text-muted-foreground">
                            {isIncoming ? "Sent you a connection request" : "You sent a connection request"}
                          </div>
                          <div className="mt-1">
                            <span className={`text-xs px-2 py-1 rounded-full border ${
                              req.status === 'pending' ? 'bg-amber-50 text-amber-600 border-amber-200' : 
                              req.status === 'accepted' ? 'bg-green-50 text-green-600 border-green-200' : 
                              'bg-red-50 text-red-600 border-red-200'
                            }`}>
                              {req.status.charAt(0).toUpperCase() + req.status.slice(1)}
                            </span>
                            <span className="text-xs text-muted-foreground ml-2">
                              {new Date(req.timestamp).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex gap-2 w-full md:w-auto mt-2 md:mt-0">
                        {isIncoming && req.status === 'pending' && (
                          <>
                            <Button 
                              size="sm" 
                              variant="outline" 
                              className="w-full md:w-auto"
                              onClick={() => handleRequestAction(req.id, 'rejected')}
                            >
                              Decline
                            </Button>
                            <Button 
                              size="sm" 
                              className="w-full md:w-auto bg-brainbarter-sage hover:bg-brainbarter-mint text-white"
                              onClick={() => handleRequestAction(req.id, 'accepted')}
                            >
                              Accept
                            </Button>
                          </>
                        )}
                        {req.status === 'accepted' && (
                          <Button 
                            size="sm" 
                            variant="outline" 
                            className="w-full md:w-auto border-brainbarter-sage text-brainbarter-sage"
                            onClick={() => navigate(`/messages?user=${otherUser.uid}`)}
                          >
                            <MessageSquare className="h-4 w-4 mr-2" /> Message
                          </Button>
                        )}
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Dashboard;
