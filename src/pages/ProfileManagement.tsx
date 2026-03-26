import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { updateUserProfile } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { UserPen, User, Globe, GraduationCap, MapPin, Briefcase, Plus, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import Navbar from "@/components/Navbar";
import { useNavigate } from "react-router-dom";

const ProfileManagement = () => {
  const { currentUser, loading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [displayName, setDisplayName] = useState(currentUser?.displayName || "");
  const [photoURL, setPhotoURL] = useState(currentUser?.photoURL || "");
  const [interestedDomains, setInterestedDomains] = useState("");
  const [learningGoals, setLearningGoals] = useState("");
  const [location, setLocation] = useState("");
  const [occupation, setOccupation] = useState("");
  const [bio, setBio] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [seeking, setSeeking] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState("");
  const [newSeeking, setNewSeeking] = useState("");

  useEffect(() => {
    if (!loading && !currentUser) {
      navigate("/");
    }
  }, [currentUser, loading, navigate]);

  // Load profile data from localStorage
  useEffect(() => {
    if (currentUser) {
      const savedProfile = localStorage.getItem(`profile_${currentUser.uid}`);
      if (savedProfile) {
        const profileData = JSON.parse(savedProfile);
        setSkills(profileData.skills || []);
        setSeeking(profileData.seeking || []);
        setInterestedDomains(profileData.interestedDomains || "");
        setLearningGoals(profileData.learningGoals || "");
        setLocation(profileData.location || "");
        setOccupation(profileData.occupation || "");
        setBio(profileData.bio || "");
      }
      // Update form fields when currentUser changes
      setDisplayName(currentUser.displayName || "");
      setPhotoURL(currentUser.photoURL || "");
    }
  }, [currentUser]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const objectUrl = URL.createObjectURL(file);
      setPhotoURL(objectUrl);
    }
  };

  const addSkill = () => {
    if (newSkill.trim() && !skills.includes(newSkill.trim())) {
      setSkills([...skills, newSkill.trim()]);
      setNewSkill("");
    }
  };

  const removeSkill = (skillToRemove: string) => {
    setSkills(skills.filter(skill => skill !== skillToRemove));
  };

  const addSeeking = () => {
    if (newSeeking.trim() && !seeking.includes(newSeeking.trim())) {
      setSeeking([...seeking, newSeeking.trim()]);
      setNewSeeking("");
    }
  };

  const removeSeeking = (seekingToRemove: string) => {
    setSeeking(seeking.filter(item => item !== seekingToRemove));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (currentUser) {
        await updateUserProfile(currentUser, displayName, photoURL);
        
        // Save extended profile data to localStorage
        const profileData = {
          skills,
          seeking,
          interestedDomains,
          learningGoals,
          location,
          occupation,
          bio,
          displayName,
          photoURL,
          uid: currentUser.uid,
          email: currentUser.email
        };
        
        localStorage.setItem(`profile_${currentUser.uid}`, JSON.stringify(profileData));
        
        toast({
          title: "Profile Updated",
          description: "Your profile has been updated successfully. Your matches will now be calculated!",
        });
        
        // Navigate to dashboard after profile setup
        navigate("/dashboard");
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      toast({
        title: "Error",
        description: "Failed to update profile. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Show loading only if we're sure there's no user and we're not loading
  if (!currentUser && loading) {
    return (
      <div className="min-h-screen bg-brainbarter-light flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brainbarter-sage mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Remove the currentUser check - let Dashboard handle authentication
  // if (!currentUser && !loading) {
  //   return (
  //     <div className="min-h-screen bg-brainbarter-light flex items-center justify-center">
  //       <div className="text-center">
  //         <UserPen className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
  //         <h2 className="text-2xl font-bold mb-2">Please log in</h2>
  //         <p className="text-muted-foreground mb-4">You need to be logged in to manage your profile.</p>
  //         <Button onClick={() => navigate('/')} className="bg-brainbarter-teal hover:bg-brainbarter-dark">
  //           Go to Login
  //         </Button>
  //       </div>
  //     </div>
  //   );
  // }

  // If we're still loading or don't have user yet, show loading but allow form to render
  if (loading && !currentUser) {
    // Continue to loading check below
  }

  return (
    <div className="min-h-screen bg-brainbarter-light">
      <Navbar />
      <div className="py-6">
        <div className="container mx-auto px-4">
          <Card className="max-w-2xl mx-auto">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserPen className="h-6 w-6" />
                Profile Management
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="flex flex-col items-center space-y-4">
                  <Avatar className="h-24 w-24">
                    <AvatarImage src={photoURL} alt={displayName} />
                    <AvatarFallback>
                      <User className="h-12 w-12" />
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoChange}
                      className="hidden"
                      id="photo-upload"
                    />
                    <Label
                      htmlFor="photo-upload"
                      className="cursor-pointer inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2"
                    >
                      Change Photo
                    </Label>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="displayName">Display Name</Label>
                  <Input
                    id="displayName"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Enter your display name"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    value={currentUser?.email || ""}
                    disabled
                    className="bg-muted"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="bio" className="flex items-center gap-2">
                    <User className="h-4 w-4" />
                    Bio
                  </Label>
                  <Textarea
                    id="bio"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Tell us a little about yourself"
                    className="min-h-[100px]"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="location" className="flex items-center gap-2">
                      <MapPin className="h-4 w-4" />
                      Location
                    </Label>
                    <Input
                      id="location"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="City, Country"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="occupation" className="flex items-center gap-2">
                      <Briefcase className="h-4 w-4" />
                      Occupation
                    </Label>
                    <Input
                      id="occupation"
                      value={occupation}
                      onChange={(e) => setOccupation(e.target.value)}
                      placeholder="Your current role or profession"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="interestedDomains" className="flex items-center gap-2">
                    <Globe className="h-4 w-4" />
                    Interested Domains
                  </Label>
                  <Input
                    id="interestedDomains"
                    value={interestedDomains}
                    onChange={(e) => setInterestedDomains(e.target.value)}
                    placeholder="E.g., Web Development, Machine Learning, Design"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <UserPen className="h-4 w-4" />
                    Skills I Can Teach
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      value={newSkill}
                      onChange={(e) => setNewSkill(e.target.value)}
                      placeholder="Add a skill you can teach"
                      onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSkill())}
                    />
                    <Button type="button" onClick={(e) => { e.preventDefault(); addSkill(); }} size="sm">
                      <Plus className="h-4 w-4 pointer-events-none" />
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {skills.map((skill) => (
                      <div key={skill} className="flex items-center gap-1 bg-brainbarter-sage/10 text-brainbarter-dark px-3 py-1 rounded-full text-sm">
                        {skill}
                        <button
                          type="button"
                          onClick={(e) => { e.preventDefault(); removeSkill(skill); }}
                          className="ml-1 text-brainbarter-dark hover:text-red-500"
                        >
                          <X className="h-3 w-3 pointer-events-none" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <GraduationCap className="h-4 w-4" />
                    Skills I Want to Learn
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      value={newSeeking}
                      onChange={(e) => setNewSeeking(e.target.value)}
                      placeholder="Add a skill you want to learn"
                      onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSeeking())}
                    />
                    <Button type="button" onClick={(e) => { e.preventDefault(); addSeeking(); }} size="sm">
                      <Plus className="h-4 w-4 pointer-events-none" />
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {seeking.map((item) => (
                      <div key={item} className="flex items-center gap-1 bg-brainbarter-green/10 text-brainbarter-dark px-3 py-1 rounded-full text-sm">
                        {item}
                        <button
                          type="button"
                          onClick={(e) => { e.preventDefault(); removeSeeking(item); }}
                          className="ml-1 text-brainbarter-dark hover:text-red-500"
                        >
                          <X className="h-3 w-3 pointer-events-none" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <Button type="submit" className="w-full">
                  Save Changes
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ProfileManagement;
